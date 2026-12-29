"""Serves public/ on 127.0.0.1. Usage: python3 serve.py [port]"""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        # Bluefy and Cloudflare otherwise keep serving an old copy of the page.
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
handler = partial(Handler, directory=Path(__file__).parent / 'public')
ThreadingHTTPServer(('127.0.0.1', port), handler).serve_forever()
