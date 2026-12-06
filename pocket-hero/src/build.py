import os
here = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(here, 'index.src.html')).read()
js = '\n'.join(open(os.path.join(here, f)).read() for f in ['pixel.js', 'engine.js', 'render.js', 'audio.js', 'editor.js', 'ui.js'])
js = '"use strict";\n' + js
out = src.replace('<!--SCRIPTS-->', js)
dst = os.path.dirname(here)
os.makedirs(dst, exist_ok=True)
open(os.path.join(dst, 'index.html'), 'w').write(out)
print(len(out))
