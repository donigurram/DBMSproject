# music/urls.py
from django.urls import path
from . import views, views_auth

urlpatterns = [
    # songs
    path('songs/', views.get_all_songs),
    path('songs/mood/<str:mood>/', views.get_songs_by_mood),
    path('songs/lang/<str:lang>/', views.get_songs_by_language),
    path('songs/search/<str:query>/', views.search_songs),
    path('songs/play/', views.record_play),        # POST { song_id }
    path('songs/top/', views.get_top_songs),
    path('songs/for-you/', views.for_you),

    # auth
    path('auth/signup/', views_auth.signup_view),
    path('auth/login/', views_auth.login_view),
    path('auth/google/', views_auth.google_oauth_view),
    path('auth/instagram/', views_auth.instagram_oauth_view),
]
