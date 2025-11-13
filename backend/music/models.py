# music/models.py
from django.db import models
from django.contrib.auth import get_user_model

User = get_user_model()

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


class PlayHistory(models.Model):
    """
    Keeps a record every time a song is played.
    user is optional (keeps compatibility with existing anonymous records).
    """
    song = models.ForeignKey(Song, on_delete=models.CASCADE)
    played_at = models.DateTimeField(auto_now_add=True)
    user = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True, related_name='play_history')

    def __str__(self):
        who = self.user.email if self.user and getattr(self.user, "email", None) else "anon"
        return f"{self.song.name} played at {self.played_at} by {who}"


class OAuthProfile(models.Model):
    """
    Minimal local mapping for OAuth providers to your User model.
    This avoids creating duplicate local users and stores provider metadata.
    """
    PROVIDER_GOOGLE = "google"
    PROVIDER_INSTAGRAM = "instagram"

    PROVIDER_CHOICES = [
        (PROVIDER_GOOGLE, "Google"),
        (PROVIDER_INSTAGRAM, "Instagram"),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="oauth_profiles")
    provider = models.CharField(max_length=32, choices=PROVIDER_CHOICES)
    provider_id = models.CharField(max_length=255)  # provider unique id (e.g., Google's sub)
    display_name = models.CharField(max_length=255, null=True, blank=True)
    avatar = models.CharField(max_length=500, null=True, blank=True)
    raw = models.JSONField(null=True, blank=True)

    class Meta:
        unique_together = ("provider", "provider_id")

    def __str__(self):
        return f"{self.provider} profile for {self.user}"
