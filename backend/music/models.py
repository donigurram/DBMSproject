from django.db import models

class Song(models.Model):
    name = models.CharField(max_length=255)
    artists = models.CharField(max_length=255)
    movie = models.CharField(max_length=255, null=True, blank=True)
    language = models.CharField(max_length=100)
    mood = models.CharField(max_length=100)
    duration_ms = models.IntegerField()
    file = models.CharField(max_length=500)
    albumArt = models.CharField(max_length=500)

    def __str__(self):
        return self.name


class PlayHistory(models.Model):   # ✅ OUTSIDE Song
    song = models.ForeignKey(Song, on_delete=models.CASCADE)
    played_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.song.name} played at {self.played_at}"
