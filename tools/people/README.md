# Player detail
How the detail pictures and face movements in `cricket/models/` were made. The people are Microsoft Rocketbox avatars (MIT licence, credited in the game).
- `faces.mjs` reads the original avatars (FBX) and writes `faces.bin`: how far each point of each head moves to blink, smile, shout and scowl.
- `folds.py` writes `*_folds.webp`: which way the cloth faces (red, green) and how deep in a crease it is (blue).
- `mask.py` tidies `*_mask.webp`: what is shirt, trousers and trim.
- `lids.py` gives closed eyes the colour of the lid in `*_head.webp`.
The scripts expect the original pictures and models beside them in `tga/`, `fbx/` and `raw/`; those are too big to keep here.
`*_face.webp` holds which way the skin faces (red, green) and where it shines (blue).
