# music/serializers.py
from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import Song, PlayHistory

User = get_user_model()

class SongSerializer(serializers.ModelSerializer):
    class Meta:
        model = Song
        fields = "__all__"


class PlayHistorySerializer(serializers.ModelSerializer):
    song = SongSerializer(read_only=True)

    class Meta:
        model = PlayHistory
        fields = ("id", "song", "played_at")


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = User
        fields = ("id", "email", "password", "first_name", "last_name")

    def create(self, validated_data):
        password = validated_data.pop("password")
        email = validated_data.get("email")
        user = User.objects.create(**validated_data)
        user.username = email
        user.set_password(password)
        user.save()
        return user
