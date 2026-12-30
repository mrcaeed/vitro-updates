The three tutorial videos. `v.html?n=1..3` holds the animated scenes, `seek(t)` draws second t.
To render: put the fonts, icons.svg and 15 fps frames of the clips (`f/night001.jpg` …, 640×360) beside it, serve the folder on port 8175,
run `ren.js K OF` with Playwright, then join the frames: `ffmpeg -framerate 30 -i o1/%05d.jpg -crf 24 -pix_fmt yuv420p -movflags +faststart android-tv.mp4`.
The scene times are in `STEPS` in build.py; the captions come from the guide texts.
