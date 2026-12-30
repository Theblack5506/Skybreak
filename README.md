# Skybreak

Local arena fighter for up to eight players. See PLAY.md for controls. Open the host page on 127.0.0.1 and use Tab to display the phone QR codes.

## Play on the same Wi-Fi

Install Python 3.11 or newer. From this directory run the following commands.

```sh
python -m pip install -r requirements.txt
python server.py
```

Open http://127.0.0.1:8765 on the host computer. Other players can use the computer's local network address with port 8765. Use a trusted network.

## Network safety

Use this on a trusted local network only. Game traffic is unencrypted. Do not forward the game port to the internet. Keep signing keys, room codes and local settings out of version control.
