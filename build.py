import os
d=os.path.dirname(os.path.abspath(__file__))
t=open(d+'/src/template.html').read()
t=t.replace('/*@@ENGINE@@*/',open(d+'/src/engine.js').read()).replace('/*@@APP@@*/',open(d+'/src/app.js').read())
open(d+'/index.html','w').write(t)
print('built',len(t))
