from music.models import Song

SONGS = [
    {"name": "Ammadu Lets Do Kummudu", "artists": "Devi Sri Prasad", "movie": "Khaidi No 150", "language": "Telugu", "mood": "Party", "duration_ms": 228000, "file": "/songs/1-Ammadu Lets Do Kummudu-SenSongsMp3.Co.mp3", "albumArt": "/posters/khaidi_no_150.jpeg"},
    {"name": "Neeru Neeru", "artists": "Shankar Mahadevan", "movie": "Khaidi No 150", "language": "Telugu", "mood": "Romantic", "duration_ms": 198000, "file": "/songs/5-Neeru Neeru-SenSongsMp3.Co.mp3", "albumArt": "/posters/khaidi_no_150.jpeg"},
    {"name": "Ratthaalu", "artists": "Jasmine Sandlas, DSP", "movie": "Khaidi No 150", "language": "Telugu", "mood": "Party", "duration_ms": 205000, "file": "/songs/4-Ratthaalu-SenSongsMp3.Co.mp3", "albumArt": "/posters/khaidi_no_150.jpeg"},

    {"name": "Love Me Again", "artists": "DSP", "movie": "Nannaku Prematho", "language": "Telugu", "mood": "Sad", "duration_ms": 240000, "file": "/songs/4-Love Me Again-SenSongsMp3.Co.mp3", "albumArt": "/posters/nannaku_prematho.jpeg"},
    {"name": "Follow Follow", "artists": "DSP", "movie": "Nannaku Prematho", "language": "Telugu", "mood": "Chill", "duration_ms": 210000, "file": "/songs/1- Follow Follow-SenSongsMp3.Co.mp3", "albumArt": "/posters/nannaku_prematho.jpeg"},
    {"name": "Love Dhebba", "artists": "DSP", "movie": "Nannaku Prematho", "language": "Telugu", "mood": "Romantic", "duration_ms": 215000, "file": "/songs/5-Love Dhebba-SenSongsMp3.Co.mp3", "albumArt": "/posters/nannaku_prematho.jpeg"},

    {"name": "Andamaina Lokam", "artists": "DSP", "movie": "Jai Lava Kusa", "language": "Telugu", "mood": "Happy", "duration_ms": 210000, "file": "/songs/Andamaina Lokam-SenSongsMp3.Co.mp3", "albumArt": "/posters/jai_lava_kusa.jpeg"},
    {"name": "Dochestha", "artists": "DSP", "movie": "Jai Lava Kusa", "language": "Telugu", "mood": "Energetic", "duration_ms": 220000, "file": "/songs/Dochestha-SenSongsMp3.Co.mp3", "albumArt": "/posters/jai_lava_kusa.jpeg"},
    {"name": "Raavana", "artists": "DSP", "movie": "Jai Lava Kusa", "language": "Telugu", "mood": "Energetic", "duration_ms": 225000, "file": "/songs/Raavana-SenSongsMp3.Co.mp3", "albumArt": "/posters/jai_lava_kusa.jpeg"},

    {"name": "Thakadimithom", "artists": "DSP", "movie": "Arya", "language": "Telugu", "mood": "Happy", "duration_ms": 200000, "file": "/songs/Thakadimithom-SenSongsMp3.Com.mp3", "albumArt": "/posters/arya.jpg"},
    {"name": "Nuvvunte", "artists": "DSP", "movie": "Arya", "language": "Telugu", "mood": "Romantic", "duration_ms": 210000, "file": "/songs/Nuvvunte-SenSongsMp3.Com.mp3", "albumArt": "/posters/arya.jpg"},
    {"name": "Feel My Love", "artists": "DSP", "movie": "Arya", "language": "Telugu", "mood": "Romantic", "duration_ms": 230000, "file": "/songs/Feel My Love-SenSongsMp3.Com.mp3", "albumArt": "/posters/arya.jpg"},
    {"name": "Aa Ante Amalapuram", "artists": "DSP", "movie": "Arya", "language": "Telugu", "mood": "Party", "duration_ms": 205000, "file": "/songs/Aa Ante Amalapuram-SenSongsMp3.Com.mp3", "albumArt": "/posters/arya.jpg"},

    {"name": "Kokki", "artists": "Unknown", "movie": "Coolie", "language": "Telugu", "mood": "Energetic", "duration_ms": 200000, "file": "/songs/Kokki.mp3", "albumArt": "/posters/coolie.jpeg"},
    {"name": "Monica", "artists": "Unknown", "movie": "Coolie", "language": "Telugu", "mood": "Happy", "duration_ms": 205000, "file": "/songs/Monica.mp3", "albumArt": "/posters/coolie.jpeg"},
    {"name": "I Am The Danger", "artists": "Unknown", "movie": "Coolie", "language": "Telugu", "mood": "Chill", "duration_ms": 210000, "file": "/songs/I Am The Danger.mp3", "albumArt": "/posters/coolie.jpeg"},
    {"name": "Powerhouse", "artists": "Unknown", "movie": "Coolie", "language": "Telugu", "mood": "Energetic", "duration_ms": 215000, "file": "/songs/Powerhouse.mp3", "albumArt": "/posters/coolie.jpeg"},
    {"name": "Mobsta", "artists": "Unknown", "movie": "Coolie", "language": "Telugu", "mood": "Sad", "duration_ms": 215000, "file": "/songs/Mobsta.mp3", "albumArt": "/posters/coolie.jpeg"},
]

def run():
    for s in SONGS:
        Song.objects.get_or_create(**s)
    print("✅ Songs inserted successfully")
