import bpy, sys, math, numpy as np
sys.path.insert(0,'.'); from geo import *
from mathutils import Vector
arg=sys.argv[sys.argv.index('--')+1:]; out,W,H,SPP,view=arg[0],int(arg[1]),int(arg[2]),int(arg[3]),arg[4]
S=bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
S.render.engine='CYCLES'; c=S.cycles; c.samples=SPP; c.use_denoising=True; c.device='GPU'
pr=bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type='METAL'; pr.get_devices()
for d in pr.devices: d.use=d.type=='METAL'
S.render.resolution_x,S.render.resolution_y=W,H; S.view_settings.view_transform=arg[6]; S.view_settings.exposure=float(arg[7])
def mat(name,col,rough,coat=.0):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree; b=n.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Specular IOR Level'].default_value=.22; b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.25
    t=n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=34; t.inputs['Detail'].default_value=8
    co=n.nodes.new('ShaderNodeTexCoord'); n.links.new(co.outputs['Object'],t.inputs['Vector'])
    bp=n.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.06; bp.inputs['Distance'].default_value=.02
    n.links.new(t.outputs['Fac'],bp.inputs['Height']); n.links.new(bp.outputs['Normal'],b.inputs['Normal']); return m
ox=mat('ox',(.108,.0055,.0145),.66,0); top=mat('top',(.62,.72,.78),.38,.1) if view.startswith('ice') else ox
def slab(polys,z0,z1,m,bev=.02):
    cu=bpy.data.curves.new('s','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=(z1-z0)/2-bev; cu.bevel_depth=bev; cu.bevel_resolution=3; cu.offset=-bev
    for p in polys:
        s=cu.splines.new('POLY'); s.points.add(len(p)-1); s.use_cyclic_u=True; s.use_smooth=False
        s.points.foreach_set('co',np.c_[p[:,0]-5.16,3.63-p[:,1],np.zeros(len(p)),np.ones(len(p))].ravel())
    o=bpy.data.objects.new('s',cu); S.collection.objects.link(o); o.location.z=(z0+z1)/2; cu.materials.append(m); return o
step,h,N=.62,.16,44
for n in range(N):
    k=n*step; polys=[outline(k)]
    for hh in (H1,H2):
        g=grow(hh,-k)
        if g['b']-g['t']>.25 and g['rx']>.05: polys.append(solo(g))
    slab(polys,-(n+1)*h,-n*h+(.55 if n==0 else 0),top if n==0 else ox)
def area(loc,tgt,sx,sy,e,col):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size,l.size_y,l.energy,l.color=sx,sy,e,col
    o=bpy.data.objects.new('a',l); S.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.10,.02,.03,1); w.node_tree.nodes['Background'].inputs[1].default_value=.25
L={'a':[((-13,10,11),(0,0,0),7,7,5200,(1,.86,.84)),((17,6,7),(3,0,0),6,6,1500,(.75,.9,1))],
'b':[((-2,17,10),(-1,0,0),16,4,6500,(1,.88,.86)),((16,-4,9),(2,0,0),5,5,900,(.75,.9,1))],
'c':[((24,19,24),(-2,-1,0),10,10,24000,(1,.9,.88)),((-14,-6,10),(-4,-2,0),8,8,1300,(.75,.88,1))]}
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.10,.02,.03,1); w.node_tree.nodes['Background'].inputs[1].default_value=.25
area((15,13,8),(1,0,0),9,5,5200,(.80,.92,1)); area((-4,-14,12),(2,0,0),8,8,380,(1,.55,.5))
for x in L[arg[5]]: area(*x)
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); S.collection.objects.link(co); S.camera=co
V={'hero':((-7.6,-14,20.5),(-6.1,-.4,-.6),33),'tall':((-1.0,-12,27),(.2,7.0,-.6),33),'end':((15,-16,15),(13,-5.5,-3),40),'og':((-5.2,-13,19),(-3.6,.1,-.6),36)}
p,t,f=V[view.replace('ice-','')]; co.location=p; co.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler(); cam.lens=f
S.render.image_settings.file_format='PNG'; S.render.filepath=out; bpy.ops.render.render(write_still=True)
