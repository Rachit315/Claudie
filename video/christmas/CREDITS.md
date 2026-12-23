# Sound credits

Nothing here is AI-generated. Every effect was uploaded to Freesound between 2006 and February 2022.
None of these licences requires attribution; the list is here so the sources can be checked.

**Music:** "Jingle Bells" (2020), Starlifter and Roots in Blue, United States Air Force Band of Mid-America. Public domain.
https://commons.wikimedia.org/wiki/File:Jingle_Bells_(2020)_-_Starlifter_and_Roots_in_Blue_-_United_States_Air_Force_Band_of_Mid-America.mp3

**Effects:** all Creative Commons 0 (public domain dedication).

| File | Sound | By | Page |
| --- | --- | --- | --- |
| 110641 | Santa, ho ho ho | canucklovingbrit | https://freesound.org/s/110641/ |
| 621003 | Cannon explosion | SamsterBirdies | https://freesound.org/s/621003/ |
| 458398 | Christmas cracker / confetti cannon | Breviceps | https://freesound.org/s/458398/ |
| 26349 | Party popper | Streety | https://freesound.org/s/26349/ |
| 457528 | Avalanche hit | Breviceps | https://freesound.org/s/457528/ |
| 369506 | Sleigh bells hit | Selector | https://freesound.org/s/369506/ |
| 541360 | Sleigh bell, short | JoshuaPomeroy | https://freesound.org/s/541360/ |
| 422630 | Steps on snow | Aurelon | https://freesound.org/s/422630/ |
| 393811 | Swish | deleted_user_6479820 | https://freesound.org/s/393811/ |
| 570459 | Pop | SplendidJams | https://freesound.org/s/570459/ |
| 452379 | Small bell | steffcaffrey | https://freesound.org/s/452379/ |

Fonts: Exo 2 and Inter, SIL Open Font License. All artwork is drawn by this repository's own sticker engine.

## Rebuild

    node atlas.mjs                 # bake the stickers
    node render.mjs video out      # 1200 frames, three lossless parts
    python mix.py out/mix.wav      # soundtrack (numpy, scipy, imageio-ffmpeg)

Join the three parts and add the sound with ffmpeg. `scene.html` plays the animation live from any static server.
