# music/views.py
from django.db.models import Q, Count
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .models import Song, PlayHistory
from .serializers import SongSerializer


# ----------------------------------------------------------
#  ALL SONGS
# ----------------------------------------------------------
@api_view(["GET"])
@permission_classes([AllowAny])
def get_all_songs(request):
    songs = Song.objects.all()
    return Response(SongSerializer(songs, many=True).data)


# ----------------------------------------------------------
#  SONGS BY MOOD
# ----------------------------------------------------------
@api_view(["GET"])
@permission_classes([AllowAny])
def get_songs_by_mood(request, mood):
    songs = Song.objects.filter(mood__iexact=mood)
    return Response(SongSerializer(songs, many=True).data)


# ----------------------------------------------------------
#  SONGS BY LANGUAGE
# ----------------------------------------------------------
@api_view(["GET"])
@permission_classes([AllowAny])
def get_songs_by_language(request, lang):
    songs = Song.objects.filter(language__iexact=lang)
    return Response(SongSerializer(songs, many=True).data)


# ----------------------------------------------------------
#  SEARCH SONGS
# ----------------------------------------------------------
@api_view(["GET"])
@permission_classes([AllowAny])
def search_songs(request, query):
    songs = Song.objects.filter(
        Q(name__icontains=query) |
        Q(artists__icontains=query) |
        Q(movie__icontains=query) |
        Q(language__icontains=query) |
        Q(mood__icontains=query)
    )
    return Response(SongSerializer(songs, many=True).data)


# ----------------------------------------------------------
#  RECORD PLAY  (POST)
#  Supports logged-in user and anonymous
# ----------------------------------------------------------
@api_view(["POST"])
@permission_classes([AllowAny])  # frontend will send token if logged in
def record_play(request):
    song_id = request.data.get("song_id")

    if not song_id:
        return Response({"error": "song_id required"}, status=400)

    try:
        song = Song.objects.get(id=song_id)
    except Song.DoesNotExist:
        return Response({"error": "Song not found"}, status=404)

    user = request.user if (request.user and request.user.is_authenticated) else None

    PlayHistory.objects.create(song=song, user=user)

    return Response({"message": "play recorded"})


# ----------------------------------------------------------
#  GLOBAL TOP SONGS (fallback)
# ----------------------------------------------------------
@api_view(["GET"])
@permission_classes([AllowAny])
def get_top_songs(request):
    top = (
        PlayHistory.objects.values("song")
        .annotate(play_count=Count("song"))
        .order_by("-play_count")[:20]
    )

    song_ids = [t["song"] for t in top]
    counts = {t["song"]: t["play_count"] for t in top}

    songs = Song.objects.filter(id__in=song_ids)

    result = []
    for s in songs:
        result.append({
            "id": s.id,
            "name": s.name,
            "artists": s.artists,
            "movie": s.movie,
            "language": s.language,
            "mood": s.mood,
            "duration_ms": s.duration_ms,
            "file": s.file,
            "albumArt": s.albumArt,
            "play_count": counts.get(s.id, 0),
        })

    result.sort(key=lambda x: -x["play_count"])
    return Response(result)


# ----------------------------------------------------------
#  PERSONALIZED "FOR YOU"
# ----------------------------------------------------------
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def for_you(request):
    user = request.user

    # --------------------------
    # Top moods played by user
    # --------------------------
    mood_counts = (
        PlayHistory.objects.filter(user=user)
        .values("song__mood")
        .annotate(cnt=Count("id"))
        .order_by("-cnt")
    )
    top_moods = [m["song__mood"] for m in mood_counts[:3] if m["song__mood"]]

    # --------------------------
    # Top languages played by user
    # --------------------------
    lang_counts = (
        PlayHistory.objects.filter(user=user)
        .values("song__language")
        .annotate(cnt=Count("id"))
        .order_by("-cnt")
    )
    top_langs = [l["song__language"] for l in lang_counts[:2] if l["song__language"]]

    # Exclude songs they already listened to a lot
    played_ids = list(
        PlayHistory.objects.filter(user=user)
        .values_list("song_id", flat=True)
    )

    # Candidate query
    qs = Song.objects.all()

    # --------------------------------------------
    # PRIORITY 1: songs with top moods
    # --------------------------------------------
    preferred = Song.objects.none()
    if top_moods:
        preferred = qs.filter(mood__in=top_moods).exclude(id__in=played_ids)[:30]

    # PRIORITY 2: languages
    if not preferred.exists() and top_langs:
        preferred = qs.filter(language__in=top_langs).exclude(id__in=played_ids)[:30]

    # PRIORITY 3: both mood + language
    if not preferred.exists() and top_moods and top_langs:
        preferred = qs.filter(
            mood__in=top_moods,
            language__in=top_langs
        ).exclude(id__in=played_ids)[:30]

    # PRIORITY 4: fallback to global top songs
    if not preferred.exists():
        top = (
            PlayHistory.objects.values("song")
            .annotate(play_count=Count("song"))
            .order_by("-play_count")[:30]
        )
        song_ids = [t["song"] for t in top]
        preferred = Song.objects.filter(id__in=song_ids)

    return Response(SongSerializer(preferred, many=True).data)
