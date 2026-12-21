from .base import *

SECRET_KEY = SECRET_KEY or "development-only-key-never-use-in-production"
DEBUG = True
DEMO_PAYMENTS = not RAZORPAY_KEY_ID
DATABASES["default"]["NAME"] = BASE_DIR / "local.sqlite3"

ALLOWED_HOSTS = [
    "localhost",
    "127.0.0.1",
    "preplate.onrender.com",
]

CORS_ALLOWED_ORIGINS = ["http://localhost:3000", "http://127.0.0.1:3000"]

EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"

REST_FRAMEWORK["DEFAULT_RENDERER_CLASSES"] = [
    "rest_framework.renderers.JSONRenderer",
    "rest_framework.renderers.BrowsableAPIRenderer",
]

CHANNEL_LAYERS = {"default": {"BACKEND": "channels.layers.InMemoryChannelLayer"}}
CELERY_TASK_ALWAYS_EAGER = True
