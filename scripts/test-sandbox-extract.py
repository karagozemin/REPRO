import io
import subprocess
import sys
import tarfile
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).with_name('sandbox-extract.py')


class ExtractorTests(unittest.TestCase):
    def run_archive(self, members):
        with tempfile.TemporaryDirectory() as temp:
            base = Path(temp)
            archive = base / 'source.tar.gz'
            with tarfile.open(archive, 'w:gz') as tar:
                for name, content in members:
                    info = tarfile.TarInfo(name)
                    data = content.encode()
                    info.size = len(data)
                    tar.addfile(info, io.BytesIO(data))
            destination = base / 'output'
            result = subprocess.run([sys.executable, str(SCRIPT), str(archive), str(destination)], capture_output=True, text=True)
            return result.returncode, list(destination.rglob('*')) if destination.exists() else []

    def test_accepts_regular_file(self):
        code, files = self.run_archive([('repo/test.node-test.mjs', 'const ok = true')])
        self.assertEqual(code, 0)
        self.assertTrue(any(path.name == 'test.node-test.mjs' for path in files))

    def test_rejects_traversal(self):
        code, _ = self.run_archive([('repo/../../escape', 'bad')])
        self.assertNotEqual(code, 0)

    def test_rejects_duplicate_path(self):
        code, _ = self.run_archive([('repo/test.node-test.mjs', 'one'), ('repo/test.node-test.mjs', 'two')])
        self.assertNotEqual(code, 0)


if __name__ == '__main__':
    unittest.main()
