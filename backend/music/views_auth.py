# music/views_auth.py
import requests
from django.contrib.auth import authenticate, get_user_model
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken

from .serializers import RegisterSerializer
from .models import OAuthProfile

User = get_user_model()


# -------------------------------------
# JWT helper
# -------------------------------------
def make_jwt(user):
    refresh = RefreshToken.for_user(user)
    return {
        "refresh": str(refresh),
        "access": str(refresh.access_token)
    }


# -------------------------------------
# EMAIL SIGNUP
# -------------------------------------
@api_view(["POST"])
@permission_classes([AllowAny])
def signup_view(request):
    serializer = RegisterSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        tokens = make_jwt(user)
        return Response({
            "user_id": user.id,
            "email": user.email,
            **tokens
        })
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# -------------------------------------
# EMAIL LOGIN
# -------------------------------------
@api_view(["POST"])
@permission_classes([AllowAny])
def login_view(request):
    email = request.data.get("email")
    password = request.data.get("password")

    if not email or not password:
        return Response({"detail": "email and password required"}, status=400)

    user = authenticate(username=email, password=password)
    if not user:
        return Response({"detail": "invalid credentials"}, status=401)

    tokens = make_jwt(user)
    return Response({
        "user_id": user.id,
        "email": user.email,
        **tokens
    })


# -------------------------------------
# GOOGLE LOGIN
# -------------------------------------
@api_view(["POST"])
@permission_classes([AllowAny])
def google_oauth_view(request):
    """
    FRONTEND must send:
    { "id_token": "<google_id_token>" }
    """
    id_token = request.data.get("id_token")
    if not id_token:
        return Response({"detail": "id_token required"}, status=400)

    try:
        google_res = requests.get(
            "https://oauth2.googleapis.com/tokeninfo",
            params={"id_token": id_token},
            timeout=5
        )
        if google_res.status_code != 200:
            return Response({"detail": "invalid id_token"}, status=400)

        info = google_res.json()
    except:
        return Response({"detail": "google verification failed"}, status=500)

    gid = info.get("sub")
    email = info.get("email")
    name = info.get("name")
    picture = info.get("picture")

    if not gid or not email:
        return Response({"detail": "google token missing email or sub"}, status=400)

    # find or create user
    profile = OAuthProfile.objects.filter(
        provider="google",
        provider_id=gid
    ).first()

    if profile:
        user = profile.user
    else:
        user = User.objects.filter(email=email).first()
        if not user:
            user = User.objects.create(username=email, email=email, first_name=name or "")
            user.set_unusable_password()
            user.save()

        OAuthProfile.objects.create(
            user=user,
            provider="google",
            provider_id=gid,
            display_name=name,
            avatar=picture,
            raw=info
        )

    tokens = make_jwt(user)
    return Response({
        "user_id": user.id,
        "email": user.email,
        **tokens
    })


# -------------------------------------
# INSTAGRAM LOGIN
# -------------------------------------
@api_view(["POST"])
@permission_classes([AllowAny])
def instagram_oauth_view(request):
    """
    FRONTEND must send:
    { "access_token": "<instagram_access_token>" }
    """
    access_token = request.data.get("access_token")
    if not access_token:
        return Response({"detail": "access_token required"}, status=400)

    try:
        res = requests.get(
            "https://graph.instagram.com/me",
            params={"fields": "id,username", "access_token": access_token},
            timeout=5
        )
        if res.status_code != 200:
            return Response({"detail": "invalid instagram token"}, status=400)

        info = res.json()
    except:
        return Response({"detail": "instagram verification failed"}, status=500)

    instagram_id = info.get("id")
    username = info.get("username")

    if not instagram_id:
        return Response({"detail": "instagram id missing"}, status=400)

    # find or create
    profile = OAuthProfile.objects.filter(
        provider="instagram",
        provider_id=instagram_id
    ).first()

    if profile:
        user = profile.user
    else:
        # Instagram does NOT give email → use synthetic email
        synthetic_email = f"{username or instagram_id}@instagram.local"

        user = User.objects.filter(email=synthetic_email).first()
        if not user:
            user = User.objects.create(
                username=synthetic_email,
                email=synthetic_email,
                first_name=username or ""
            )
            user.set_unusable_password()
            user.save()

        OAuthProfile.objects.create(
            user=user,
            provider="instagram",
            provider_id=instagram_id,
            display_name=username,
            raw=info
        )

    tokens = make_jwt(user)
    return Response({
        "user_id": user.id,
        "email": user.email,
        **tokens
    })
