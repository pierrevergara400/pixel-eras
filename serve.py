# Servidor de desarrollo de PIXEL ERAS: igual que `python -m http.server`, pero sin caché,
# para que al recargar la página siempre se carguen los archivos recién editados.
import http.server, sys, os

class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, must-revalidate')
        self.send_header('Expires', '0')
        super().end_headers()

if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    http.server.ThreadingHTTPServer(('', port), NoCache).serve_forever()
