import asyncio
import json
import time

from channels.db import database_sync_to_async
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.authentication import JWTAuthentication

from channels.generic.websocket import AsyncWebsocketConsumer


class OrderConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        protocols = self.scope.get("subprotocols", [])
        if len(protocols) != 2 or protocols[0] != "preplate":
            await self.close()
            return
        auth = JWTAuthentication()
        try:
            token = auth.get_validated_token(protocols[1])
            user = await database_sync_to_async(auth.get_user)(token)
        except AuthenticationFailed:
            await self.close()
            return
        self.group_name = f"user_{user.id}"
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept("preplate")
        loop = asyncio.get_running_loop()
        self.expiry = loop.call_later(
            max(0, token["exp"] - time.time()),
            lambda: loop.create_task(self.close(4001)),
        )

    async def disconnect(self, close_code):
        if hasattr(self, "expiry"):
            self.expiry.cancel()
        if hasattr(self, "group_name"):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def order_status_update(self, event):
        await self.send(text_data=json.dumps(event["payload"]))
