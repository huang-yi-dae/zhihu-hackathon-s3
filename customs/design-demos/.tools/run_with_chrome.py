import runpy
import sys
from playwright.sync_api import BrowserType

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
_original_launch = BrowserType.launch


def launch_with_chrome(self, *args, **kwargs):
    kwargs.setdefault("executable_path", CHROME)
    return _original_launch(self, *args, **kwargs)


BrowserType.launch = launch_with_chrome
script = sys.argv[1]
sys.argv = [script, *sys.argv[2:]]
runpy.run_path(script, run_name="__main__")
