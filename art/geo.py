import numpy as np
# The DD mark in units of 100 source px, y down, origin at the mark's top left. 10.32 x 7.26
D1=dict(l=0,t=0,b=4.93,cx=4.23,rx=2.65); D2=dict(l=3.81,t=2.65,b=7.26,cx=8.11,rx=2.21)
H1=dict(l=1.43,t=1.14,b=3.80,cx=4.185,rx=1.20); H2=dict(l=5.19,t=3.81,b=6.165,cx=7.83,rx=1.08)
def grow(d,k): return dict(l=d['l']-k,t=d['t']-k,b=d['b']+k,cx=d['cx'],rx=d['rx']+k)
def inside(d,x,y):
    cy=(d['t']+d['b'])/2; ry=(d['b']-d['t'])/2
    return (x>=d['l'])&(y>=d['t'])&(y<=d['b'])&((x<=d['cx'])|(((x-d['cx'])/d['rx'])**2+((y-cy)/ry)**2<=1))
def arc(d,n=420):
    a=np.linspace(-np.pi/2,np.pi/2,n); cy=(d['t']+d['b'])/2; ry=(d['b']-d['t'])/2
    return np.c_[d['cx']+d['rx']*np.cos(a),cy+ry*np.sin(a)]
def solo(d): return np.r_[[[d['l'],d['t']]],arc(d),[[d['l'],d['b']]]]
def outline(k=0):
    a,b=grow(D1,k),grow(D2,k); p=arc(a); hit=np.argmax(inside(b,p[:,0],p[:,1])); p=p[:hit]
    top=np.c_[np.linspace(b['l'],b['cx'],3000),np.full(3000,b['t'])]; q=np.r_[top,arc(b)[1:]]
    out=~inside(a,q[:,0],q[:,1]); q=q[np.argmax(out):]
    keep=np.r_[True,~((q[1:-1,1]==b['t'])&(q[:-2,1]==b['t'])&(q[2:,1]==b['t'])),True]; q=q[keep]
    return np.r_[[[a['l'],a['t']]],p,q,[[b['l'],b['b']],[b['l'],a['b']],[a['l'],a['b']]]]
