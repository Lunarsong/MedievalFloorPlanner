"""Medieval Floor Planner modular kit. Metres, Z up, +X along a facade, -Y faces the street."""
from math import sin, cos, pi, radians, sqrt, dist, atan2, hypot
from random import Random

OAK='75452c'; DARK='4e3024'; CUT='95603d'; HONEY='ae7947'; LIME='ebce9c'
IRON='3b3c42'; GOLD='d49b4f'; RED='ab4530'; BLUE='2d6770'; LIGHT='ffb851'
ROCK=['938778','a5937a','897f74','afa18d','948679']
SLATE=['435975','485972','526982','3d5066','50647b','47586c']
PALE=['d9bd91','ccb290','e6c99f','c4aa87']
parts={}

def start(name, group, snap):
    global mesh, rng
    rng=Random(name)
    mesh=parts[name]=dict(group=group,snap=snap,verts=[],faces=[],colors=[],axes=[])

def loop(a,b,c,axis=None):
    # A pair of corresponding rings, first ring's normal points to the second.
    v=mesh['verts']; i=len(v); n=len(a)
    v.extend(a+b)
    f=[list(range(i+n-1,i-1,-1)),list(range(i+n,i+2*n))]
    for j in range(n):
        k=(j+1)%n
        f.append([i+j,i+k,i+n+k,i+n+j])
    mesh['faces'].extend(f)
    mesh['colors'].extend([c]*len(f))
    mesh['axes'].extend([axis]*len(f))

def box(x,y,z,w,d,h,c=OAK,b=0,angle=0):
    assert min(w,d,h)>0
    a=w/2; e=d/2; b=min(b,a*.75,e*.75)
    pts=[(-a,-e),(a,-e),(a,e),(-a,e)] if not b else [
        (-a+b,-e),(a-b,-e),(a,-e+b),(a,e-b),(a-b,e),(-a+b,e),(-a,e-b),(-a,-e+b)]
    ct,st=cos(angle),sin(angle)
    def ring(t):return [(x+ct*u-st*v,y+st*u+ct*v,z+t) for u,v in pts]
    axis=(0,0,1) if h>=max(w,d) else (ct,st,0) if w>=d else (-st,ct,0)
    first=len(mesh['faces'])
    loop(ring(-h/2),ring(h/2),c,axis)
    if b:
        # Continue the grain around all eight arrises, with a single
        # closing seam at the back. Short caps and rails run across the rim.
        chart=mesh.setdefault('wood_uv',{})
        run=0
        for k in range(8):
            j=(k+6)%8
            end=run+dist(pts[j],pts[(j+1)%8])
            coords=[(run,z-h/2),(end,z-h/2),(end,z+h/2),(run,z+h/2)]
            chart[first+2+j]=[(u/.75+.137,v/2) if axis[2] else (v/.75,u/2)
                              for u,v in coords]
            run=end

def profile(points,y,thick,c,axis=(1,0,0)):
    # Counterclockwise silhouette in XZ. Reverse if necessary.
    if sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(points,points[1:]+points[:1]))<0:
        points=points[::-1]
    loop([(x,y+thick/2,z) for x,z in points],[(x,y-thick/2,z) for x,z in points],c,axis)

def beam(x1,z1,x2,z2,y,w,d,c=OAK):
    l=hypot(x2-x1,z2-z1)
    a,b=(z2-z1)*w/(2*l),(x1-x2)*w/(2*l)
    profile([(x1+a,z1+b),(x2+a,z2+b),(x2-a,z2-b),(x1-a,z1-b)],y,d,c,(x2-x1,0,z2-z1))

def yz(x,y1,z1,y2,z2,w,h,c):
    if y1>y2:y1,y2,z1,z2=y2,y1,z2,z1
    def ring(x0):return [(x0,y1,z1),(x0,y2,z2),(x0,y2,z2+h),(x0,y1,z1+h)]
    loop(ring(x-w/2),ring(x+w/2),c,(0,y2-y1,z2-z1))

def turn(x,y,rings,n,c,phase=0):
    def ring(z,r):return [(x+r*cos(i*2*pi/n+phase),y+r*sin(i*2*pi/n+phase),z) for i in range(n)]
    # No capped intermediate faces.
    v=mesh['verts']; f=mesh['faces']; start=len(v)
    for k,(z,r) in enumerate(rings):
        i=len(v)
        v.extend(ring(z,r))
        if not k:f.append(list(range(start+n-1,start-1,-1)))
        else:
            for j in range(n):
                a=i+j;b=i+(j+1)%n
                f.append([a-n,b-n,b,a])
    f.append(list(range(i,i+n)))
    mesh['colors'].extend([c]*(2+(len(rings)-1)*n))
    mesh['axes'].extend([(0,0,1)]*(2+(len(rings)-1)*n))

def pin(x,z,depth=.245,r=.021,c=HONEY):
    points=[(x+r*cos(i*pi/4),z+r*sin(i*pi/4)) for i in range(8)]
    profile(points,0,depth,c)

def curved_doors():
    # A shared chord table cuts the surround, plaster spandrels and planks.
    # The round portal replaces two bays. The flat threshold is a chord
    # above the low point so there is room for feet at either side.
    for circular in (False,True):
        name='Round' if circular else 'Arch'
        m=2 if circular else 1
        r=1.15 if circular else .7
        rise=r if circular else .54
        spring=1.02 if circular else 1.88
        t=.16 if circular else .144
        start(name+'Frame','Bay',('4 m, two bays, omit middle post' if circular else '2 m bay')+'. Curved through opening, facing -Y')
        box(m,0,2.7,2*m-.23,.221,.2,OAK)
        # Build each half from the crown to the foot, then clip to Z=0.
        def cut(points,h=0):
            out=[]
            for p,q in zip(points,points[1:]+points[:1]):
                if p[1]>=h:out.append(p)
                if (p[1]-h)*(q[1]-h)<0:
                    out.append((p[0]+(q[0]-p[0])*(h-p[1])/(q[1]-p[1]),h))
            return out
        for s in (-1,1):
            run=0
            def casing(pts,y,d,c):
                if len(pts)<3:return
                j=len(mesh['faces'])
                profile(pts,y,d,c,(s*cos(aa),0,-sin(aa)))
                # Match the grain on both faces, across every chord.
                chart=mesh.setdefault('wood_uv',{})
                for face in range(j,j+2+len(pts)):
                    chart[face]=[]
                    for idx in mesh['faces'][face]:
                        x,distance,z=mesh['verts'][idx]
                        a=atan2(s*(x-m)/r,(z-spring)/rise)
                        a=max(aa,min(bb,a)) if circular else min((aa,bb),key=lambda h:abs(h-a))
                        depth=hypot(x-m,z-spring)-hypot(r*sin(a),rise*cos(a))
                        along=run+dist(at(aa),at(bb))*(a-aa)/(bb-aa)
                        chart[face].append((depth/.75,along/2) if face<=j+1 else (distance/.75,along/2))
                    if face>j+1 and max(v for u,v in chart[face])-min(v for u,v in chart[face])<1e-7:
                        del chart[face]
            def at(a,depth=0):return (m+s*(r+depth)*sin(a),spring+(rise+depth)*cos(a))
            count=20 if circular else 9
            for i in range(count*(2 if circular else 1)):
                aa=i*pi/(2*count);bb=(i+1)*pi/(2*count)
                stone=circular and aa>1.98
                pts=cut([at(aa),at(bb),at(bb,t),at(aa,t)])
                casing(pts,0,.284,ROCK[1] if stone else CUT)
                lip=cut([at(aa,.013),at(bb,.013),at(bb,.045),at(aa,.045)])
                casing(lip,-.15,.028,HONEY)
                run+=dist(at(aa),at(bb))
            # One concave plaster spandrel per side. No internal cuts or
            # duplicate end caps where successive stones meet the infill.
            end=m+s*(m-.115)
            outline=[(m,2.60),(end,2.60),(end,-.4)]
            if not circular:outline.append((m+s*(r+t),-.4))
            for i in reversed(range((2 if circular else 1)*count+1)):
                outline.append(at(i*pi/(2*count),t))
            profile(cut(outline),0,.152,LIME)
            if circular:
                box(m+s*1.605,0,1.504,.154,.217,2.192,OAK)
                box(m+s*1.60,0,.204,.543,.261,.408,ROCK[1])
            else:
                x=m+s*(r+t/2)
                box(x,0,.125,t+.02,.324,.25,ROCK[1],.009)
                box(x,0,(.25+spring)/2,t,.284,spring-.25,CUT)
                box(m+s*(r+.029),-.15,(.25+spring)/2,.032,.028,spring-.25,HONEY)
                box(x,0,spring-.043,t+.038,.316,.087,OAK,.008)
            for a in (.42,1.13):pin(*at(a,t*.62),.307,.021,GOLD)
        z=rise+spring
        profile([(m-.086,z+t+.012),(m-.058,z+.004),(m+.058,z+.004),(m+.086,z+t+.012)],0,.34,OAK)
        pin(m,z+t*.5,.358,.036,GOLD)
        # Make one backing and individual vertical staves clipped to the
        # same ellipse. Coordinates are relative to the left hinge.
        start(name+'Door','Joinery','At local left spring tangent on the inside face. Swing +90 degrees.')
        rad=r-.012
        def edge(x,sign):
            return spring+sign*(rise-.012)*sqrt(max(0,1-((x-rad)/rad)**2))
        def strip(l,h,pieces):
            xs=[l+(h-l)*i/pieces for i in range(pieces+1)]
            top=[(x,edge(x,1)) for x in xs]
            bottom=[(x,edge(x,-1)) for x in reversed(xs)] if circular else [(h,.014),(l,.014)]
            return cut(top+bottom,.014)
        # Avoid duplicate points at the spring tangencies.
        body=strip(0,2*rad,64)
        if circular:body=body[:65]+body[66:-1]
        profile(body,-.058,.068,DARK,(0,0,1))
        n=11 if circular else 7
        for i in range(n):
            pts=strip(i*2*rad/n+.003,(i+1)*2*rad/n-.003,8)
            profile(pts,-.058,.085,[CUT,OAK,'885031',CUT][i%4],(0,0,1))
        for z in ([.58,1.46] if circular else [.4,1.72]):
            x0=.114 if circular else .012
            x1=rad*1.56
            box((x0+x1)/2,-.057,z,x1-x0,.119,.09,IRON)
            for j in (x0+.063,x1*.45,x1-.069):box(j,-.057,z,.033,.136,.033,GOLD)
            profile([(x1-.06,z),(x1+.01,z+.082),(x1+.105,z),(x1+.01,z-.082)],-.06,.122,IRON)
        x=rad if circular else 1.20
        for y in (-.122,.007):
            profile([(x-.12,1.04),(x,1.19),(x+.12,1.04),(x,.89)],y,.052,IRON)
            profile([(x+.068*cos(i*pi/10),1.04+.068*sin(i*pi/10)) for i in range(20)],y,.157,GOLD)

def timber():
    start('Post','Frame','Grid node. Shared 230 mm upright with visible pins')
    profile([(-.115,0),(.115,0),(.115,2.8),(-.115,2.8)],0,.23,OAK,(0,0,1))
    # Pins are on the receiving timber.
    for z in (.083,2.695):pin(0,z,.245,.022)
    start('Plate','Frame','Continuous 2 m wall plate beneath the eaves, at the eave datum')
    box(1,-.057,-.10,2,.114,.20,DARK)
    box(1,-.128,-.138,2,.028,.034,CUT)
    start('PlankFloor','Frame','2 x 2 m from southwest corner. Walk at Z=0, finished ceiling at -0.20')
    # One repeating board field with staggered joints in the material.
    box(1,1,-.1,2,2,.20,CUT)
    for j in range(2):
        box(.5+j,1,-.25,.115,2,.10,OAK)
    for name in ('Doorway','Hatch','Window'):
        start(name,'Bay','2 m along +X, post centres at 0 and 2. Add Post separately')
        box(1,0,2.7,1.77,.221,.20,OAK)
        w={'Doorway':1.4,'Hatch':1.44,'Window':1.08}[name]
        a=1-w/2
        door=name=='Doorway'
        z0=0 if door else .99
        top=2.35 if door else 2.25
        post=.155 if door else .12
        for s in (-1,1):
            x=1+s*(w/2+post*.5)
            foot=.238 if door else z0
            box(x,0,(top+foot)/2,post,.236,top-foot,OAK,.012)
            gap=a-.115-post
            if gap>1e-6:
                box(1+s*(.885-gap/2),0,1.30 if door else 1.365,gap,.148,2.60 if door else 2.47,LIME)
            if door:
                box(x,-.127,1.294,.026,.028,2.112,CUT,.005)
                box(x,0,.119,post+.008,.286,.238,ROCK[1],.008)
            pin(x,top+.073,.278,.022)
        if door:
            box(1,0,2.475,1.77,.263,.25,CUT,.008)
            box(1,-.144,2.556,1.77,.027,.037,OAK)
            for x in (.93,1,1.07):
                profile([(x-.026,2.451),(x,2.494),(x+.026,2.451),(x,2.408)],-.135,.015,GOLD)
        else:
            box(1,0,2.509,w+2*post,.148,.182,LIME)
            box(1,0,2.334,w+2*post,.25,.168,CUT,.008)
            box(1,0,.505,w+2*post,.148,.75,LIME)
            reach=.306 if name=='Hatch' else .268
            box(1,(.155-reach)/2,.935,w+2*post+.08,.155+reach,.11,CUT,.016)
            for side in (-1,1):
                x=1+side*(w/2-.096)
                # The plumb cut sits in a foot, the upper cut lodges in the sill.
                box(x,-.092,.732,.118,.083,.31,OAK,.008)
                yz(x,-reach+.038,.838,-.117,.631,.091,.078,CUT)
                box(x,-.138,.636,.035,.017,.035,HONEY)
            if name=='Window':
                box(1,0,1.62,.074,.169,1.26,OAK,.01)
                box(1,0,1.826,w,.118,.071,CUT)
                # Lead cames are cut to the reveal. The panes stay open.
                for incline in (-1,1):
                    for i in range(-4,6):
                        u0=i*.287
                        za,zb=1.,2.24
                        l=max(-.54, (za-1.42-u0)/1.48 if incline>0 else (1.42+u0-zb)/1.48)
                        r=min(.54,(zb-1.42-u0)/1.48 if incline>0 else (1.42+u0-za)/1.48)
                        if r-l>.016:
                            beam(1+l,1.42+u0+incline*l*1.48,1+r,1.42+u0+incline*r*1.48,.013*incline,.013,.018,IRON)
        if name!='Doorway':box(1,0,.065,1.77,.208,.13,DARK)
    start('Folded','Joinery','Pair of shutters, each folded at the mid strap, place at Window origin')
    w=1.08
    for s in (-1,1):
        # A 540 mm half-leaf folds at a centre strap. It parks
        # beside the reveal, clear of the neighbouring window.
        hinge=1+s*(w/2+.009)
        for j in range(2):
            x=hinge+s*.135
            y=-.145-.062*j
            box(x,y,1.62,.27,.044,1.26,OAK if not j else CUT,.006)
            for k in (-1,1):
                box(x+k*.115,y-.022,1.62,.034,.015,1.245,DARK,.003)
            for z in (1.153,2.087):
                box(x,y-.026,z,.268,.016,.044,IRON)
                if j:box(x-s*.074,y-.038,z,.023,.012,.023,GOLD)
        for z in (1.153,2.087):
            box(hinge,-.132,z,.035,.069,.131,IRON,.006)
            box(hinge+s*.266,-.176,z,.025,.08,.095,IRON,.006)
    start('Shutter','Joinery','540 mm leaf from the hinge. Left and mirrored right use the same mesh.')
    for i in range(3):
        box(.09+.18*i,0,.63,.179,.046,1.26,[CUT,OAK,CUT][i],.002)
    for side in (-1,1):
        for z in (.18,1.08):
            box(.237,.028*side,z,.473,.018,.055,IRON)
            for t in (.048,.408):box(t,.041*side,z,.023,.013,.023,GOLD)
    for z in (.18,1.08):turn(0,0,[(z-.056,.037),(z+.056,.037)],8,IRON)
    start('Door','Joinery','Left hinge on inner face, at (0.31,0.057,0) of Doorway. Swing +90 degrees')
    box(.69,0,1.17,1.38,.066,2.32,DARK)
    for i in range(7):
        box((i+.5)*1.38/7,0,1.17,1.38/7-.006,.083,2.32,rng.choice([CUT,OAK,'885031']))
    for z in (.38,1.94):
        box(.49,0,z,1.02,.11,.095,IRON)
        for j in (.08,.42,.93):box(j,0,z,.032,.129,.03,GOLD)
    box(1.215,0,1.10,.11,.128,.21,IRON)
    box(1.20,0,1.11,.16,.21,.042,GOLD)
    # Put the hinge at the inside face so the open leaf clears the jamb.
    mesh['verts']=[(x,y-.057,z) for x,y,z in mesh['verts']]
    curved_doors()
    start('Stair','Joinery','2 x 4 m opening from local (0,0). Rise 3 m along +Y')
    for i in range(16):
        # House each riser in the board below it. The first nosing
        # clears the newel and the last tread ends flush at the landing.
        a=i*.25+(.008 if i==0 else 0)
        b=(i+1)*.25+(.028 if i<15 else 0)
        box(1,(a+b)*.5,(i+1)*.1875-.046,2 if i==15 else 1.46,b-a,.092,CUT)
        box(1,.041+i*.25,i*.1875+.05,1.44,.044,.1,OAK)
    for x in (.248,1.752):
        # Closed returns reach into the first and last landing posts. At a
        # wall the same ends are buried in the lining. No tread above y=4.
        sign=1 if x>1 else -1
        for y,z in [(.096,0),(3.904,3)]:
            box(x+sign*.197,y,z+.977,.272,.099,.097,CUT,.006)
            box(x+sign*.197,y,z+.086,.272,.093,.088,DARK,.005)
            box(x+sign*.166,y,z+.53,.057,.061,.84,OAK,.005)
        # Both sloping rails have the same 3:4 pitch. Cut every spindle
        # parallel to the sockets, 18 mm into the string and handrail.
        yz(x,.145,.082,3.855,2.8645,.124,.232,DARK)
        yz(x,.149,.858+.75*.149,3.851,.858+.75*3.851,.105,.095,CUT)
        for j in range(1,16):
            y=.096+j*3.808/16
            yz(x,y-.032,.21+.75*(y-.032),y+.032,.21+.75*(y+.032),.066,.667,OAK)
        for y,foot in [(.096,0),(3.904,2.984)]:
            top=1.164 if not foot else 4.145
            box(x,y,(top+foot)/2,.138,.132,top-foot,OAK,.009)
            box(x,y,top-.033,.15,.146,.027,DARK,.009)
            box(x,y,top+.014,.175,.175,.051,CUT,.012)
            box(x,y,top+.05,.145,.145,.024,HONEY,.01)
    start('Guard','Joinery','2 m along +X, floor on local -Y and opening on +Y')
    # A housed shoe lies fully on the finished floor even over the plank gaps.
    y=-.097
    box(1,y,.052,2,.099,.104,DARK)
    for i in range(1,8):box(.25*i,y,.517,.064,.072,.852,OAK,.007)
    for x in (.096,1.904):
        box(x,y,.56,.142,.155,1.067,OAK,.008)
        box(x,y,1.1,.162,.173,.048,CUT,.011)
    box(1,y,.977,2,.116,.108,CUT,.008)
    start('Newel','Joinery','Corner of a guard return. Floor on +X and -Y, void on -X +Y')
    box(.097,-.097,.55,.214,.214,1.10,DARK,.006)
    box(.097,-.097,1.10,.225,.225,.051,CUT,.018)
    box(.097,-.097,1.136,.157,.157,.026,OAK,.014)
    box(.097,-.097,.08,.211,.211,.164,CUT,.01)
    start('Stoop','Joinery','Centred on doorway at Z=0. Two 0.15 m steps from street')
    box(0,-.55,-.23,1.88,1.1,.16,ROCK[0],.05)
    box(0,-.415,-.075,1.75,.53,.15,ROCK[3],.04)

def dress():
    start('Awning','Props','Centre on Hatch, at floor datum, projects to -Y')
    for i in range(9):
        x=(i-4)*.201
        c='943421' if i%2 else 'b74d2d'
        for j in range(4):
            def curve(t):return -.97*(1-t),2.105+.479*t-.088*sin(t*pi)
            y0,z0=curve(j/4);y1,z1=curve((j+1)/4)
            yz(x,y0,z0,y1,z1,.201,.027,c)
        profile([(x-.1005,2.128),(x+.1005,2.128),(x+.1005,2.008),(x+.058,1.964),(x,1.947),(x-.058,1.964),(x-.1005,2.008)],-.964,.026,c)
        box(x,-.983,2.044,.201,.014,.019,'dfac66')
    for x in (-.83,.83):yz(x,-.91,2,0,1.40,.064,.085,CUT)
    box(0,-.91,2.039,1.883,.074,.07,DARK)
    start('InnSign','Props','At bracket base on a post. Projects towards -Y')
    box(0,-.09,0,.12,.12,.58,IRON)
    box(0,-.65,.205,.105,1.3,.105,IRON)
    yz(0,-.59,.18,0,-.24,.055,.067,IRON)
    for y in (-.49,-1.03):box(0,y,.016,.03,.03,.3,IRON)
    box(0,-.76,-.45,.093,.84,.714,DARK,.02)
    box(0,-.76,-.45,.108,.775,.645,BLUE)
    # Brass bird on both faces, in the YZ plane.
    silhouette=[(-.33,.13),(-.08,.032),(.19,.082),(.27,.065),(.34,.015),
                (.23,.012),(.06,-.081),(-.09,-.056),(-.34,-.19),(-.197,-.01)]
    for pts in (silhouette,[(-.07,-.01),(-.245,.26),(.016,.166),(.117,.024)]):
        def face(x):return [(x*(1.04 if len(pts)==4 else 1),-.76+y,z-.45) for y,z in reversed(pts)]
        loop(face(-.061),face(.061),GOLD)
    start('Lantern','Props','Mount on wall at lamp centre, faces -Y')
    box(0,-.18,.27,.056,.42,.06,IRON)
    turn(0,-.32,[(-.255,.04),(-.196,.16),(-.145,.15)],6,IRON)
    turn(0,-.32,[(-.145,.115),(.136,.145)],6,LIGHT)
    turn(0,-.32,[(.136,.18),(.178,.18),(.253,.055)],6,IRON)
    for i in range(6):
        a=i*pi/3
        box(.131*cos(a),-.32+.131*sin(a),0,.023,.022,.30,IRON)
    start('Setts','Street','2 x 2 m paving tile')
    box(1,1,-.09,2,2,.18,'setts')
    start('Herbs','Props','Planting clump at street level. Keep outside the threshold route.')
    for i in range(38):
        x=rng.uniform(-.33,.33);y=rng.uniform(-.16,.16)
        z=rng.uniform(.12,.46)
        a=rng.random()*2*pi;ca,sa=cos(a),sin(a)
        c=rng.choice(['4c6630','697e31','375430','8b9238'])
        pts=[(x,y,-.025),(x+.12*ca-.042*sa,y+.12*sa+.042*ca,z*.76),(x+.23*ca,y+.23*sa,z),
             (x+.12*ca+.042*sa,y+.12*sa-.042*ca,z*.76)]
        idx=len(mesh['verts']);mesh['verts'].extend(pts+[(x+.094*ca,y+.094*sa,z*.69)])
        for k in range(4):
            tri=[idx+k,idx+(k+1)%4,idx+4]
            mesh['faces'].append(tri)
            mesh['colors'].append(c);mesh['axes'].append(None)
        if i%7==0:
            turn(x,y,[(0,.012),(z+.14,.008)],4,'4c6630')
            turn(x,y,[(z+.06,.024),(z+.155,.043),(z+.225,.012)],5,'ae87b3')

def projections():
    start('Oriel','Bay','Faceted bay with a 180 mm inside stool, bevelled outer sill and drip. Faces -Y')
    # Clear 1.44 m reveal through the wall. Five posts carry the pitched cap.
    box(1,0,.434,1.77,.165,.868,LIME)
    box(1,0,2.615,1.77,.16,.37,LIME)
    box(1,0,2.713,1.77,.223,.174,OAK)
    box(1,0,2.351,1.77,.246,.176,CUT,.012)
    box(1,0,.094,1.77,.213,.188,DARK)
    for x in (.192,1.808):
        box(x,0,1.558,.154,.226,1.416,OAK,.008)
        pin(x,2.361,.263)
        u=x+.293*(1 if x<1 else -1)
        box(u,-.107,.604,.149,.112,.418,DARK,.009)
        yz(u,-.623,.69,-.128,.42,.119,.124,CUT)
        box(u,-.396,.707,.132,.56,.073,OAK,.007)
    pts=[(.233,-.043),(.46,-.716),(1.,-.716),(1.54,-.716),(1.767,-.043)]
    def shelf(z,r,t,c):
        def layer(h):return [(1+(x-1)*r,y*r,h) for x,y in pts]
        loop(layer(z),layer(z+t),c)
    # A single closed sill projects through the wall into the room. The
    # back of the old shelf stopped outdoors, leaving exposed plaster.
    def sill(w,d,reach,z):
        return [(x,y,z) for x,y in [
            (1-w,reach),(1-w,-.09),(.43,-d),(1.57,-d),(1+w,-.09),(1+w,reach)]]
    loop(sill(.80,.782,.112,.712),sill(.82,.812,.129,.797),DARK)
    loop(sill(.82,.811,.13,.797),sill(.851,.848,.177,.831),OAK)
    loop(sill(.865,.867,.196,.831),sill(.865,.867,.196,.911),CUT)
    loop(sill(.865,.867,.196,.911),sill(.844,.846,.18,.934),HONEY)
    box(1,.10,.778,1.52,.079,.122,OAK,.009)
    box(1,.145,.738,1.556,.029,.037,CUT,.006)
    for x in (.485,1.515):
        box(x,.12,.644,.094,.083,.169,DARK,.012)
        yz(x,.114,.571,.183,.769,.074,.058,CUT)
    shelf(2.214,1.042,.13,OAK)
    shelf(2.329,1.157,.065,CUT)
    # The four panes follow the facet tangents and sit between the stiles.
    for i,((x,y),(u,v)) in enumerate(zip(pts,pts[1:])):
        w=hypot(u-x,v-y);rot=atan2(v-y,u-x)
        for z,t,d,c in [(1.564,.049,.067,CUT),(1.959,.056,.086,OAK),(.982,.101,.104,CUT),(2.175,.085,.094,CUT)]:
            box((x+u)/2,(y+v)/2,z,w,d,t,c,angle=rot)
        for j in (1,2,3):
            f=j/4
            box(x+(u-x)*f,y+(v-y)*f,1.581,.017,.024,1.155,IRON,angle=rot)
    for x,y in pts:
        box(x,y,1.587,.091,.098,1.35,OAK,.012)
        for z in (1.016,2.141):box(x,y,z,.12,.133,.063,GOLD,.012)
    def lip(k,z):return [(1+(x-1)*k,y*k,z) for x,y in pts]
    loop(lip(1.16,2.389),lip(.075,2.593),'lead')
    for x,y in pts[1:-1]:
        r=1.161
        def ring(k,z):
            a,b=1+(x-1)*k,y*k
            return [(a-.018,b-.018,z),(a+.018,b-.018,z),(a+.018,b+.018,z),(a-.018,b+.018,z)]
        loop(ring(r,2.401),ring(.075,2.605),GOLD)
    start('Corbel','Joinery','Carved pendant below the outer edge of a jettied floor')
    turn(0,0,[(-.395,.031),(-.348,.061),(-.309,.051),(-.274,.093),(-.22,.09),(-.196,.131),(-.009,.132)],8,OAK,pi/8)
    turn(0,0,[(-.298,.066),(-.268,.102),(-.244,.102)],8,GOLD,pi/8)
    box(0,0,-.035,.288,.289,.087,CUT,.017)

timber()
projections()
dress()
