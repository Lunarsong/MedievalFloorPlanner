"""Close views of actual assets, using only model geometry."""
import bpy,os,json
from pathlib import Path
from mathutils import Vector
sc=bpy.context.scene
base=Path(__file__).resolve().parents[1]
sc.render.engine='CYCLES';sc.cycles.samples=int(os.getenv('SAMPLES',16));sc.cycles.use_denoising=True
sc.render.resolution_x=1050;sc.render.resolution_y=846;sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=.58
sc.world.use_nodes=True
sky=sc.world.node_tree.nodes['Background']
sky.inputs[0].default_value=(.6,.77,1.,1)
sky.inputs[1].default_value=.65
sun=sc.objects['Sun']
sun.rotation_euler=Vector((-5,7,-5.4)).to_track_quat('-Z','Y').to_euler()
sun.data.energy=3.9;sun.data.angle=.097;sun.data.color=(1,.82,.64)
bpy.ops.object.camera_add()
sc.camera=c=bpy.context.object
locations=json.loads((base/'tools/detail-views.json').read_text())
for key in os.environ['DETAILS'].split(','):
    if key in ('Abutment','InsideGable','Newel','PostFoot','Swing','LibraryWing','LibraryReturn','LibraryOriel','GalleryLight','GalleryRail','GalleryHearth','StairCourt','HighVault','StarVault','TurretRoom','TurretArch','NorthStep','NorthJoin','NorthWeb','ReadingNook','HerbRoom','StarChart'):
        bpy.ops.object.light_add(type='AREA',location=locations[key][0])
        lamp=bpy.context.object
        lamp.data.energy={'HighVault':1300,'StarVault':311,'StairCourt':168,'GalleryLight':18,'GalleryHearth':14,'GalleryRail':36,'LibraryWing':490,'InsideGable':218}.get(key,95)
        lamp.data.shape='DISK';lamp.data.size=2
        lamp.rotation_euler=(Vector(locations[key][1])-lamp.location).to_track_quat('-Z','Y').to_euler()
    eye,target,lens=locations[key]
    c.location=eye;c.rotation_euler=(Vector(target)-Vector(eye)).to_track_quat('-Z','Y').to_euler()
    c.data.lens=lens;c.data.clip_start=.025
    sc.render.filepath=str(base/os.getenv('FOLDER','tmp')/(key+'.png'))
    bpy.ops.render.render(write_still=True)
    if key in ('Abutment','InsideGable','Newel','PostFoot','Swing','LibraryWing','LibraryReturn','LibraryOriel','GalleryLight','GalleryRail','GalleryHearth','StairCourt','HighVault','StarVault','TurretRoom','TurretArch','NorthStep','NorthJoin','NorthWeb','ReadingNook','HerbRoom','StarChart'):bpy.data.objects.remove(lamp,do_unlink=True)
