from django.urls import path
from . import views

urlpatterns = [
    path('songs/', views.get_all_songs),
    path('songs/mood/<str:mood>/', views.get_songs_by_mood),
    path('songs/lang/<str:lang>/', views.get_songs_by_language),
    path('songs/search/<str:query>/', views.search_songs),
    path('songs/play/', views.record_play),        # ✅
    path('songs/for-you/', views.get_top_songs), 
    ]
