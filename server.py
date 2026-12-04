import json
import os
import time

from http.server import HTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse, parse_qs

from trie_engine import AutocompleteEngine


BASE_DIR = os.path.dirname(os.path.abspath(__file__))

DATA_FILE = os.path.join(BASE_DIR, "data", "words.json")

FRONTEND_DIR = os.path.join(BASE_DIR, "frontend")


LANGUAGES = {
    ".py": "Python",
    ".js": "JavaScript",
    ".java": "Java",
    ".c": "C",
    ".cpp": "C++",
    ".html": "HTML",
    ".css": "CSS",
    ".sql": "SQL"
}


engine = AutocompleteEngine()


with open(DATA_FILE, "r", encoding="utf-8") as file:

    words = json.load(file)

    for item in words:
        engine.insert(item)


print("Loaded words:", engine.total_words)


class AppHandler(SimpleHTTPRequestHandler):

    def __init__(self, *args, **kwargs):

        super().__init__(
            *args,
            directory=FRONTEND_DIR,
            **kwargs
        )

    def do_GET(self):

        parsed = urlparse(self.path)

        if parsed.path == "/api/suggest":

            params = parse_qs(parsed.query)

            prefix = params.get("q", [""])[0]

            filename = params.get("file", ["main.py"])[0]

            extension = os.path.splitext(filename)[1].lower()

            language = LANGUAGES.get(extension)

            start = time.perf_counter()

            if not language or not prefix:

                results = []
                operations = 0

            else:

                results, operations = engine.search(
                    prefix,
                    language
                )

            search_time = (
                time.perf_counter() - start
            ) * 1000

            response_data = {

                "suggestions": results,

                "total_words": engine.total_words,

                "matches": len(results),

                "trie_operations": operations,

                "search_time": round(search_time, 4)

            }

            response = json.dumps(
                response_data
            ).encode("utf-8")

            self.send_response(200)

            self.send_header(
                "Content-Type",
                "application/json"
            )

            self.send_header(
                "Content-Length",
                str(len(response))
            )

            self.end_headers()

            self.wfile.write(response)

        else:

            super().do_GET()


server = HTTPServer(
    ("localhost", 8000),
    AppHandler
)

print("DevComplete IDE is running!")

print("Open http://localhost:8000")

server.serve_forever()
