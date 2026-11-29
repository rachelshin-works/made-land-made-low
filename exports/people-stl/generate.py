"""Extrude the original people.js paths. Units: mm. Requires shapely."""
import math
import re
import struct
from pathlib import Path
from collections import Counter
from shapely.geometry import Polygon
from shapely.ops import unary_union, triangulate
from shapely.affinity import rotate, translate, scale
from shapely.geometry.polygon import orient

OUT = Path(__file__).resolve().parent
SOURCE = OUT.parents[1] / 'people.js'

def path_polygon(path):
    tokens = re.findall(r'[MLQZ]|-?\d+(?:\.\d+)?', path)
    points, i, command = [], 0, None
    while i < len(tokens):
        if tokens[i] in ('M', 'L', 'Q', 'Z'):
            command = tokens[i]
            i += 1
        if command == 'Z':
            break
        if command in ('M', 'L'):
            points.append((float(tokens[i]), float(tokens[i + 1])))
            i += 2
            command = 'L'
        elif command == 'Q':
            start = points[-1]
            control = tuple(map(float, tokens[i:i+2]))
            end = tuple(map(float, tokens[i+2:i+4]))
            i += 4
            for step in range(1, 25):
                t = step / 24
                points.append(tuple((1-t)**2 * start[j] + 2*(1-t)*t*control[j] + t*t*end[j] for j in (0, 1)))
    return Polygon(points)

paths = {name: path_polygon(path) for name, path in re.findall(r"const (torso|head|arm|leg) = new Path2D\('([^']+)'\)", SOURCE.read_text())}

def limb(name, x, y, angle):
    return translate(rotate(paths[name], angle, origin=(0, 0), use_radians=True), x, y)

def figure(stride):
    shape = unary_union([
        limb('arm', -4, -7, -.35-stride*.7),
        limb('leg', -2, 1, .15+stride*.65),
        paths['torso'], paths['head'],
        limb('leg', 2, 1, -.15-stride*.65),
        limb('arm', 4, -7, .35+stride*.7),
    ])
    assert shape.geom_type == 'Polygon', 'Figure must be connected'
    factor = 60 / (shape.bounds[3] - shape.bounds[1])
    shape = scale(shape, xfact=factor, yfact=-factor, origin=(0, 0))
    return orient(translate(shape, -(shape.bounds[0]+shape.bounds[2])/2, -shape.bounds[1]), sign=1)

def extrude(poly, thickness=6):
    faces = []
    for tri in triangulate(poly):
        if not poly.covers(tri):
            continue
        a, b, c = list(orient(tri, sign=1).exterior.coords)[:3]
        faces.append([(x,y,thickness) for x,y in (a,b,c)])
        faces.append([(x,y,0) for x,y in (c,b,a)])
    for ring in [poly.exterior, *poly.interiors]:
        coords = list(ring.coords)
        for a,b in zip(coords, coords[1:]):
            a0,b0 = (*a,0),(*b,0)
            a1,b1 = (*a,thickness),(*b,thickness)
            faces.extend([(a0,b0,b1), (a0,b1,a1)])
    edges = Counter(tuple(sorted((tuple(a),tuple(b)))) for face in faces for a,b in zip(face,face[1:]+face[:1]))
    assert all(count == 2 for count in edges.values()), 'Mesh must be watertight'
    volume = sum(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]) for a,b,c in faces)/6
    assert abs(volume-poly.area*thickness) < 1e-6, 'Volume mismatch'
    return faces, volume

def save_stl(name, faces):
    with (OUT / name).open('wb') as f:
        f.write(b'Map walker; millimeters; 60mm height; 6mm thickness'.ljust(80,b' '))
        f.write(struct.pack('<I',len(faces)))
        for a,b,c in faces:
            u,v = [b[i]-a[i] for i in range(3)], [c[i]-a[i] for i in range(3)]
            n = [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
            length = math.sqrt(sum(x*x for x in n))
            assert length > 0
            f.write(struct.pack('<12fH',*[x/length for x in n],*a,*b,*c,0))

if __name__ == '__main__':
    for name, stride in [('map-person-neutral.stl', .25), ('map-person-step-left.stl', -.85), ('map-person-step-right.stl', .85)]:
        poly = figure(stride)
        faces, volume = extrude(poly)
        save_stl(name, faces)
        print(f'{name}: {poly.bounds[2]-poly.bounds[0]:.2f} x 60 x 6 mm; {len(faces)} triangles; watertight; volume {volume:.2f} mm3')
