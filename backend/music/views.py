from django.http import JsonResponse
from .models import Song
from django.db.models import Q
from .models import Song, PlayHistory


def get_all_songs(request):
    songs = list(Song.objects.values())
    return JsonResponse(songs, safe=False)

def get_songs_by_mood(request, mood):
    songs = list(Song.objects.filter(mood__iexact=mood).values())
    return JsonResponse(songs, safe=False)

def get_songs_by_language(request, lang):
    songs = list(Song.objects.filter(language__iexact=lang).values())
    return JsonResponse(songs, safe=False)

 

def search_songs(request, query):
    songs = list(
        Song.objects.filter(
            Q(name__icontains=query) |
            Q(artists__icontains=query) |
            Q(movie__icontains=query) |
            Q(language__icontains=query) |
            Q(mood__icontains=query)
        ).values()
    )
    return JsonResponse(songs, safe=False)
from django.db.models import Count

from django.db.models import Count
from django.http import JsonResponse
from .models import Song, PlayHistory

def get_top_songs(request):
    top = (
        PlayHistory.objects
        .values("song")
        .annotate(play_count=Count("song"))
        .order_by("-play_count")[:10]
    )

    song_ids = [t["song"] for t in top]
    songs = Song.objects.in_bulk(song_ids)

    result = []
    for row in top:
        s = songs[row["song"]]
        result.append({
            "id": s.id,
            "name": s.name,
            "artists": s.artists.split(","),
            "movie": s.movie,
            "language": s.language,
            "mood": s.mood,
            "duration_ms": s.duration_ms,
            "file": s.file,
            "albumArt": s.albumArt,
            "play_count": row["play_count"],
        })

    return JsonResponse(result, safe=False)
from django.http import JsonResponse
from .models import Song, PlayHistory
from django.db.models import Count


def record_play(request):
    """
    Called when a user plays a song.
    We store a record in PlayHistory.
    """
    if request.method == "POST":
        song_id = request.POST.get("song_id")

        if not song_id:
            return JsonResponse({"error": "song_id is required"}, status=400)

        try:
            song = Song.objects.get(id=song_id)
            PlayHistory.objects.create(song=song)
            return JsonResponse({"message": "Play recorded successfully"})
        except Song.DoesNotExist:
            return JsonResponse({"error": "Song not found"}, status=404)

    return JsonResponse({"error": "POST required"}, status=405)



def get_top_songs(request):
    """
    Returns most played songs ranked by play count.
    """
    top = (
        PlayHistory.objects.values("song")
        .annotate(play_count=Count("song"))
        .order_by("-play_count")[:10]
    )

    song_ids = [item["song"] for item in top]
    songs = Song.objects.filter(id__in=song_ids)
    

    # Convert to JSON
    data = [
        {
            "id": s.id,
            "name": s.name,
            "artists": s.artists,
            "movie": s.movie,
            "language": s.language,
            "mood": s.mood,
            "duration_ms": s.duration_ms,
            "file": s.file,
            "albumArt": s.albumArt,
            "play_count": next((x["play_count"] for x in top if x["song"] == s.id), 0),
        }
        for s in songs
    ]

    return JsonResponse(data, safe=False)

