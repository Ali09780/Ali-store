from django.apps import AppConfig


class StoreConfig(AppConfig):
    name = 'store'

    def ready(self):
        from . import signals  # noqa: F401  (registers the post_save handler)
