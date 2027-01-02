import bpy, sys, math, numpy as np
sys.path.insert(0,'.'); from geo import *
from mathutils import Vector
arg=sys.argv[sys.argv.index('--')+1:]; out,W,H,SPP,colour=arg[0],int(arg[1]),int(arg[2]),int(arg[3]),arg[4]
S=bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
S.render.engine='CYCLES'; S.cycles.samples=SPP; S.cycles.use_denoising=True; S.cycles.device='GPU'
pr=bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type='METAL'; pr.get_devices()
for d in pr.devices: d.use=d.type=='METAL'
S.render.resolution_x,S.render.resolution_y=W,H; S.view_settings.view_transform='Standard'
C={'oxblood':((.085,.006,.013),(.66,.75,.80)),'ice':((.50,.62,.69),(.075,.006,.012)),'black':((.012,.011,.012),(.66,.75,.80))}[colour]
# the mark as a mask, printed on the body
n=1024; gx,gy=np.meshgrid((np.arange(n)+.5)/n*12-.84,(np.arange(n)+.5)/n*12-2.37); f=(inside(D1,gx,gy)|inside(D2,gx,gy))&~inside(H1,gx,gy)&~inside(H2,gx,gy)
img=bpy.data.images.new('m',n,n,is_data=True); px=np.ones((n,n,4),np.float32); px[...,:3]=f[::-1,:,None]; img.pixels.foreach_set(px.ravel()); img.update(); img.pack()
def mat(name,col,rough,metal=0,ink=None,grain=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; N=t.nodes.new; K=t.links.new
    b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    co=N('ShaderNodeTexCoord')
    if grain:
        z=N('ShaderNodeTexNoise'); z.inputs['Scale'].default_value=150; K(co.outputs['Object'],z.inputs['Vector']); bp=N('ShaderNodeBump'); bp.inputs['Strength'].default_value=grain; bp.inputs['Distance'].default_value=.01; K(z.outputs['Fac'],bp.inputs['Height']); K(bp.outputs['Normal'],b.inputs['Normal'])
    if ink:
        mp=N('ShaderNodeCombineXYZ'); sp=N('ShaderNodeSeparateXYZ'); K(co.outputs['Object'],sp.inputs[0])
        def lin(a,k,c):
            q=N('ShaderNodeMath'); q.operation='MULTIPLY_ADD'; K(a,q.inputs[0]); q.inputs[1].default_value=k; q.inputs[2].default_value=c; return q.outputs[0]
        K(lin(sp.outputs['X'],1/1.25,.5),mp.inputs[0]); K(lin(sp.outputs['Z'],1/1.25,-1.55/1.25+.5),mp.inputs[1])
        im=N('ShaderNodeTexImage'); im.image=img; im.extension='CLIP'; K(mp.outputs[0],im.inputs[0]); mx=N('ShaderNodeMix'); mx.data_type='RGBA'; K(im.outputs[0],mx.inputs[0]); mx.inputs[6].default_value=(*col,1); mx.inputs[7].default_value=(*ink,1); K(mx.outputs[2],b.inputs['Base Color'])
    return m
def spin(pts,m,r=.05):
    # round the profile's corners, then turn it
    P=[np.array(p,float) for p in pts]; o=[P[0]]
    for a,b,c in zip(P,P[1:],P[2:]):
        u,v=a-b,c-b; lu,lv=np.linalg.norm(u),np.linalg.norm(v); k=min(r,lu*.45,lv*.45); s,e=b+u/lu*k,b+v/lv*k
        o+=[(1-t)**2*s+2*t*(1-t)*b+t*t*e for t in np.linspace(0,1,9)]
    o.append(P[-1]); seg=160; V=[];F=[]
    for p in o: V+=[(p[0]*math.cos(t),p[0]*math.sin(t),p[1]) for t in np.linspace(0,2*math.pi,seg,endpoint=False)]
    for i in range(len(o)-1):
        for j in range(seg): F.append((i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j))
    me=bpy.data.meshes.new('f'); me.from_pydata(V,[],F); me.shade_smooth(); ob=bpy.data.objects.new('f',me); S.collection.objects.link(ob); me.materials.append(m); return ob
body=mat('body',C[0],.42,0,C[1],.05); steel=mat('steel',(.55,.57,.58),.24,1); cap=mat('cap',C[0],.5,0,None,.05)
fl=[spin([(0,0),(.68,0),(.68,2.45),(.46,2.86),(.46,2.95),(0,2.95)],body,.13),spin([(0,2.94),(.445,2.94),(.445,3.02),(0,3.02)],steel,.01),spin([(0,3.02),(.49,3.02),(.49,3.52),(0,3.52)],cap,.06)]
bpy.ops.mesh.primitive_torus_add(major_radius=.27,minor_radius=.055,major_segments=96,minor_segments=24,location=(0,0,3.52),rotation=(math.pi/2,0,0)); t=bpy.context.object; t.data.shade_smooth(); t.data.materials.append(cap); fl.append(t)
for o_ in fl: o_.rotation_euler.z=math.atan2(1.3,10.5)
# it stands on the mark's own D, in steps
bg=(.60,.69,.74); base=mat('base',bg,.75); 
def slab(p,z0,z1):
    cu=bpy.data.curves.new('s','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=(z1-z0)/2-.012; cu.bevel_depth=.012; cu.bevel_resolution=3
    q=cu.splines.new('POLY'); q.points.add(len(p)-1); q.use_cyclic_u=True; q.use_smooth=False; q.points.foreach_set('co',np.c_[(p[:,0]-3.1)*.42,(2.46-p[:,1])*.42,np.zeros(len(p)),np.ones(len(p))].ravel())
    o=bpy.data.objects.new('s',cu); S.collection.objects.link(o); o.location.z=(z0+z1)/2; cu.materials.append(base)
for i in range(16): slab(solo(grow(D1,i*.95)),-.2*(i+1),-.2*i)
pr_=[(-30,-3.2),(8,-3.2)]+[(8+12*math.sin(a),8.8-12*math.cos(a)) for a in np.linspace(.05,math.pi/2,40)]+[(20,40)]
me=bpy.data.meshes.new('cyc'); me.from_pydata([(x,y,z) for y,z in pr_ for x in (-60,60)],[],[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(pr_)-1)]); me.shade_smooth(); me.materials.append(base); S.collection.objects.link(bpy.data.objects.new('cyc',me))
def area(loc,tgt,sx,sy,e,col):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size,l.size_y,l.energy,l.color=sx,sy,e,col
    o=bpy.data.objects.new('a',l); S.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
area((-5,-3.5,7.5),(0,0,1),2.6,2.6,620,(1,.97,.95)); area((5.5,-1,3.5),(0,0,1.6),1.2,5,130,(.85,.93,1)); 
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.72,.82,.88,1); w.node_tree.nodes['Background'].inputs[1].default_value=.42
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); S.collection.objects.link(co); S.camera=co
p,t=(1.3,-10.5,5.4),(0.05,0,1.5); co.location=p; co.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler(); cam.lens=72
S.render.image_settings.file_format='PNG'; S.render.filepath=out; bpy.ops.render.render(write_still=True)
