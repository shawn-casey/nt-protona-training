"""Single source for the lessons: text + targets. Run build_lessons.py to write src/data/lessons.ts.

Target helpers (all coordinates are frame pixels, 1280 x 1024):
  B(x, y, w, h)        explicit box
  F(col, row_y)        a value field in Process Shape Setting / process rows: col = text x of the column
                       (X 430, Z 561, Angle/Radius 691, Amount 824), row_y = OCR y of the row label
  ADD_LINE(y)/ADD_CORNER(y)  the LINE / CORNER cells of the add-row, y = OCR y of its label
  PAD(title_y, dir)    a direction-pad arrow, title_y = OCR y of "Select the direction of the line"
  SNAP(x, y)           the control under a point (resolved from the frame's edges)
"""

def B(x, y, w, h): return ('box', x, y, w, h)
def F(col, row_y): return ('box', col - 14, row_y + 6, 116, 42)
def ADD_LINE(y): return ('box', 276, y - 17, 300, 66)
def ADD_CORNER(y): return ('box', 878, y - 17, 300, 66)
_PAD = {'nw': (356, 74), 'n': (425, 74), 'ne': (496, 74), 'w': (356, 142), 'e': (496, 142), 'sw': (356, 212), 's': (425, 212), 'se': (496, 212)}
def PAD(title_y, d):
    cx, dy = _PAD[d]; return ('box', cx - 29, title_y + dy - 29, 58, 58)
def SNAP(x, y): return ('snap', x, y)

# Common boxes
CLOSE = B(1046, 912, 113, 44)
UPDATE = B(1136, 88, 50, 46)
UPPER_PLUS = B(138, 531, 58, 36)
LOWER_PLUS = SNAP(167, 994)

LESSONS = []

def lesson(**kw):
    LESSONS.append(kw)

# ---------------------------------------------------------------------------
# Part 1: the front side
# ---------------------------------------------------------------------------
lesson(
    id='open', num='1', part=1, title='Open Protona and add a program',
    blurb='Start Protona, make a new program and find your way around the screen.',
    goal='You will open Protona, add a program called O0001, and see the three areas you will use most.',
    partFrame=6,
    recap=['Opened Protona from the NT SmartX menu', 'Added program O0001 for the Upper and Lower turrets', 'Met the process list, the Guide and the 3D view'],
    steps=[
        dict(frame=1, kind='click', box=B(900, 224, 94, 116), exact=True, say='Click Protona.', where='NT SmartX menu, second row, last icon.',
             good='On the machine you can also open Protona with the GRAPH key.'),
        dict(frame=2, kind='click', box=B(446, 936, 62, 30), say='Click ADD to start a new program.', where='Bottom left, under the program list.'),
        dict(frame=3, kind='type', box=SNAP(600, 425), value='O0001', say='Type the program name O0001.', where='The Program Name box in the Add window.',
             source='Any name works. This lesson uses O0001, the letter O then 0001.', hint='Type the letter O and then 0001.'),
        dict(frame=3, kind='click', box=B(654, 693, 64, 30), say='Click OK.', where='Bottom right of the Add window.',
             good='Upper and Lower are both ticked, so one program holds the code for both turrets.'),
        dict(frame=4, kind='click', box=B(20, 110, 44, 40), say='Click the pencil icon to edit the program.', where='Left edge of the screen, second icon from the top.'),
        dict(frame=6, kind='look', box=B(92, 128, 148, 530), say='This column is the process list.', where='Left side.',
             good='Upper is the upper turret, Lower is the lower turret. Each has its own + for adding processes.'),
        dict(frame=6, kind='look', box=B(250, 80, 292, 330), say='This is the Guide. It explains whatever field you click.', where='Top left.'),
        dict(frame=6, kind='look', box=B(548, 76, 622, 336), say='This is the 3D view. It shows the stock now and the finished part later.', where='Top right.'),
    ])

lesson(
    id='material', num='2', part=1, title='Describe the material',
    blurb='Enter the stock size. Protona fills in the rest.',
    goal='You will enter the size of the bar stock. Everything else on this form already has a sensible value.',
    partFrame=10,
    recap=['Entered the stock: Ø100 × 102 mm', 'Left the yellow defaults as they are (material, spindle speed, clearance)'],
    steps=[
        dict(frame=6, kind='type', box=SNAP(605, 704), value='100', say='Type the stock diameter: 100.', where='WORKPIECE FIGURE, the Outer diameter field.',
             source='The largest diameter on the drawing is Ø100, so the stock is a Ø100 bar.', dims=['d100'], hint='Type 100, the largest diameter on the drawing.'),
        dict(frame=7, kind='type', box=B(762, 684, 168, 44), value='102', say='Type the stock length: 102.', where='The Length field, right of Outer diameter.',
             source='The part is 100 long. The extra 2 mm is likely the 1 mm offsets at each end.', unconfirmed=True, dims=['z100'],
             hint='Type 102: the 100 mm part plus a little extra.'),
        dict(frame=8, kind='look', box=B(358, 762, 580, 96), say='Leave the yellow values as they are.', where='COMMON: material, max spindle speed and clearance.',
             good='Yellow means Protona filled in a default. You can change it when a job needs something else.'),
    ])

lesson(
    id='drawing-card', num='Card', part=1, title='Read the drawing like Protona', card=True,
    blurb='Sixty seconds on how drawing dimensions become Protona numbers.',
    goal='Before you draw the profile: three rules that turn drawing dimensions into Protona numbers.',
    partFrame=0,
    recap=['X is a diameter', 'Z0 is the right-hand face', 'Toward the chuck, Z is negative'],
    steps=[
        dict(frame=0, kind='read', say='X is a diameter.', where='Where the drawing says Ø60, you type X 60. A few fields, such as hole positions, want a radius instead: the Guide on the left of the screen always says which.', dims=['d45', 'd60', 'd90']),
        dict(frame=0, kind='read', say='Z0 is the right-hand face of the part.', where='Every length on this drawing is measured from that face.', dims=['z0']),
        dict(frame=0, kind='read', say='Toward the chuck, Z is negative.', where='"30 from the face" on the drawing becomes Z -30 in Protona.', dims=['z30', 'z50', 'z80']),
    ])

lesson(
    id='turning', num='3', part=1, title='Add a turning process',
    blurb='One click makes the roughing and the finishing process.',
    goal='You will add an outside turning process on the left spindle, using the upper turret.',
    partFrame=18,
    recap=['Added O.D. Rough and O.D. Finish with one Insert process', 'Saw the approach and cutting values Protona filled in'],
    steps=[
        dict(frame=13, kind='click', box=UPPER_PLUS, say='Click + under Upper.', where='Left column: the + just above the word Lower.'),
        dict(frame=14, kind='click', box=B(494, 396, 88, 106), say='Click L Spindle.', where='Middle of the window.',
             good='L Spindle is the left (main) spindle. R Spindle is the right one, used for the back side later.'),
        dict(frame=15, kind='click', box=B(355, 376, 110, 130), exact=True, say='Click Turning.', where='First tile, on the Outer tab.'),
        dict(frame=16, kind='click', box=B(370, 776, 470, 36), say='Click Insert process.', where='The blue button at the bottom of the window.',
             good='Rough, Finish and Face turning are already ticked, so one click makes both the roughing and the finishing process.'),
        dict(frame=18, kind='look', box=B(366, 515, 166, 42), say='Look: the approach and cutting values are already filled in.', where='FACING APPROACH, the first X field.',
             good='They come from the stock size and Nakamura\'s cutting data for the material. Yellow means you can change them.'),
    ])

lesson(
    id='profile-1', num='4a', part=1, title='Profile: start and chamfer',
    blurb='Start the shape at the smallest diameter and add the C2 chamfer.',
    goal='You will start the profile at the right-hand face, on the Ø45 diameter, with a 2 mm chamfer.',
    partFrame=30,
    recap=['Started the profile at X45 Z0', 'Added the C2 chamfer at the start point', 'Left an unknown length empty for Protona to work out'],
    steps=[
        dict(frame=21, kind='click', box=B(365, 743, 225, 37), exact=True, say='Click PROCESS SHAPE SETTING.', where='In the TURNING section.'),
        dict(frame=23, kind='type', box=F(430, 481), value='45', say='Type the start diameter: 45.', where='START row, the X field.',
             source='The smallest diameter, at the right-hand face: Ø45.', dims=['d45'],
             good='The Guide says "(diameter value)": in this field X is a diameter.', hint='Type 45, the smallest diameter on the drawing.'),
        dict(frame=24, kind='fill', box=F(561, 481), value='0', say='Click the Z field. It is already 0.', where='START row, right of X.',
             source='Z0 is the right-hand face.', dims=['z0']),
        dict(frame=25, kind='click', box=B(679, 577, 115, 33), exact=True, say='Click Chamfer.', where='The Corner list, open below the START row.', dims=['c2']),
        dict(frame=27, kind='type', box=F(824, 481), value='2', say='Type the chamfer size: 2.', where='START row, the Amount field.',
             source='C2 on the drawing: a 2 mm chamfer.', dims=['c2'], hint='Type 2, from C2 on the drawing.'),
        dict(frame=28, kind='click', box=ADD_LINE(565), say='Click LINE to add the next element.', where='The row of LINE, ARC and CORNER below the profile.'),
        dict(frame=29, kind='click', box=PAD(289, 'w'), say='Click the ← arrow.', where='The direction pad.',
             good='The line runs left, toward the chuck.'),
        dict(frame=30, kind='click', box=ADD_CORNER(651), say='Leave Z empty and click CORNER.', where='Right end of the LINE, ARC, CORNER row.',
             good='Where the drawing gives no length, leave the field empty. Protona works it out from the next element.'),
    ])

lesson(
    id='profile-2', num='4b', part=1, title='Profile: corner and first taper',
    blurb='Add the R3 corner and the 60° taper up to Ø60.',
    goal='You will add an R3 corner and the taper that rises to Ø60 at 30 mm from the face.',
    partFrame=41,
    recap=['Added the R3 corner', 'Drew the 60° taper to X60 Z-30', 'Learned that Z is negative toward the chuck'],
    steps=[
        dict(frame=31, kind='type', box=F(691, 651), value='3', say='Type the corner radius: 3.', where='CORNER row, the Radius field.',
             source='R3 on the drawing.', dims=['r3a'], hint='Type 3, from R3 on the drawing.'),
        dict(frame=32, kind='click', box=ADD_LINE(730), say='Click LINE, then the ↖ arrow.', where='The LINE cell of the add row.',
             good='↖ means the line rises as it moves toward the chuck: a taper.'),
        dict(frame=33, kind='type', box=F(430, 732), value='60', say='Type the end diameter: 60.', where='The new LINE row, the X field.',
             source='Ø60 on the drawing.', dims=['d60'], hint='Type 60, the diameter where the taper ends.'),
        dict(frame=34, kind='type', box=F(561, 732), value='-30', say='Type the end position: -30.', where='Same row, the Z field.',
             source='30 from the right-hand face. Toward the chuck, Z is negative.', dims=['z30'],
             hint='Toward the chuck, Z is negative. Type -30.'),
        dict(frame=35, kind='type', box=F(691, 732), value='60', say='Type the taper angle: 60.', where='Same row, the Angle field.',
             source='60° on the drawing.', dims=['a60'], hint='Type 60, the angle on the drawing.'),
        dict(frame=37, kind='click', box=ADD_LINE(814), say='Click LINE.', where='The add row at the bottom.'),
        dict(frame=38, kind='click', box=PAD(537, 'w'), say='Click the ← arrow.', where='The direction pad.'),
        dict(frame=39, kind='click', box=ADD_CORNER(884), say='Leave Z empty again and click CORNER.', where='Right end of the add row.'),
        dict(frame=40, kind='click', box=B(805, 797, 181, 68), say='Click CORNER-R.', where='The small window: Select chamfer or corner.'),
    ])

lesson(
    id='profile-3', num='4c', part=1, title='Profile: second taper',
    blurb='The second R3 corner and the 80° taper up to Ø90.',
    goal='You will add the second R3 corner and the steep taper that rises to Ø90 at 50 mm.',
    partFrame=46,
    recap=['Added the second R3 corner', 'Drew the 80° taper to X90 Z-50'],
    steps=[
        dict(frame=41, kind='type', box=F(691, 901), value='3', say='Type the corner radius: 3.', where='The new CORNER row, the Radius field.',
             source='The second R3 on the drawing.', dims=['r3b'], hint='Type 3.'),
        dict(frame=42, kind='click', box=PAD(684, 'nw'), say='Click the ↖ arrow for the next line.', where='LINE is already added here, so the direction pad is open.'),
        dict(frame=43, kind='type', box=F(430, 962), value='90', say='Type the end diameter: 90.', where='The new LINE row, the X field.',
             source='Ø90 on the drawing.', dims=['d90'], hint='Type 90.'),
        dict(frame=44, kind='type', box=F(561, 877), value='-50', say='Type the end position: -50.', where='Same row, the Z field.',
             source='50 from the face, toward the chuck.', dims=['z50'], hint='Toward the chuck, Z is negative. Type -50.'),
        dict(frame=45, kind='type', box=F(691, 877), value='80', say='Type the taper angle: 80.', where='Same row, the Angle field.',
             source='80° on the drawing.', dims=['a80'], hint='Type 80.'),
    ])

lesson(
    id='profile-4', num='4d', part=1, title='Profile: finish and see it in 3D',
    blurb='Close the shape and watch your part appear.',
    goal='You will finish the profile along Ø90 and up past the stock, then see the part in 3D.',
    partFrame=53,
    recap=['Ran the profile to Z-80 and up to X104', 'Saw the finished front side in 3D'],
    steps=[
        dict(frame=46, kind='click', box=ADD_LINE(960), say='Click LINE, then the ← arrow.', where='The add row at the bottom.'),
        dict(frame=47, kind='type', box=F(561, 962), value='-80', say='Type the end position: -80.', where='The new LINE row, the Z field.',
             source='The Ø90 section ends 80 from the face.', dims=['z80'],
             good='This time Z is typed: the next line goes straight up, so Protona cannot work it out.', hint='Type -80.'),
        dict(frame=48, kind='click', box=ADD_LINE(960), say='Click LINE.', where='The add row at the bottom.'),
        dict(frame=49, kind='click', box=PAD(684, 'n'), say='Click the ↑ arrow.', where='The direction pad.'),
        dict(frame=50, kind='type', box=F(430, 962), value='104', say='Type 104 to finish above the stock.', where='The new LINE row, the X field.',
             source='Just above the Ø100 stock, so the tool clears it.', dims=['d100'], hint='Type 104, a little more than the Ø100 stock.'),
        dict(frame=51, kind='click', box=UPDATE, say='Click the Update icon.', where='Top right of the view: the two curved arrows.'),
        dict(frame=53, kind='look', box=B(556, 72, 570, 426), say='Here is your part in 3D.', where='The 3D view.'),
        dict(frame=54, kind='click', box=CLOSE, say='Click CLOSE.', where='Bottom right.'),
    ])

lesson(
    id='simulate', num='5', part=1, title='Simulate and read the times',
    blurb='Run the toolpath and see how long each process takes.',
    goal='You will run the toolpath for roughing and finishing and read the machining time of each.',
    partFrame=61,
    recap=['Ran the roughing toolpath: 07:00', 'Ran the finishing toolpath: 02:43', 'The front side is programmed'],
    steps=[
        dict(frame=56, kind='click', box=B(956, 516, 121, 34), say='Click ▶ next to N10M41(O.D. ROUGH).', where='Right end of the process header.'),
        dict(frame=58, kind='look', box=B(568, 72, 556, 426), say='Watch the toolpath on the part.', where='The 3D view.',
             good='Dotted lines are rapid moves. Solid lines are cutting.'),
        dict(frame=59, kind='look', box=B(956, 516, 121, 34), say='Roughing takes 7 minutes 00 seconds.', where='The time next to ▶.'),
        dict(frame=60, kind='click', box=B(294, 517, 32, 32), say='Click the arrow to fold the process away.', where='Left of N10M41(O.D. ROUGH).'),
        dict(frame=61, kind='click', box=B(962, 662, 120, 32), say='Click ▶ next to N20M41(O.D. FINISH).', where='Second process in the list.'),
        dict(frame=63, kind='look', box=B(962, 662, 120, 32), say='Finishing takes 2 minutes 43 seconds.', where='The time next to ▶.',
             good='These are machining times. They help with planning and quoting.'),
    ])

# ---------------------------------------------------------------------------
# Part 2: holes and the back side
# ---------------------------------------------------------------------------
LOWER_PLUS_BOX = B(138, 977, 58, 36)
L_SPINDLE = B(494, 396, 88, 106)
R_SPINDLE = B(622, 396, 88, 106)
INSERT_PROCESS = B(370, 778, 470, 34)
MILLING_TAB = B(569, 220, 71, 33)
def PILL(text_y): return ('box', 962, text_y - 8, 120, 32)

lesson(
    id='side-holes', num='6', part=2, title='Side holes with the C-axis',
    blurb='Drill four Ø10 holes around the Ø60 diameter, indexing with the C-axis.',
    goal='You will add a drilling process from the side and place four holes at 90° steps.',
    partFrame=105,
    recap=['Added SIDE C RANDOM DRILL from the Side tab', 'Entered the start and base X as radius values, and the 15 mm depth', 'Placed 4 holes at Z-38, C 0 / 90 / 180 / 270', 'Drilling takes 03:08'],
    steps=[
        dict(frame=72, kind='click', box=UPPER_PLUS, say='Click + under Upper.', where='Left column: the + just above the word Lower.'),
        dict(frame=73, kind='click', box=L_SPINDLE, say='Click L Spindle.', where='Middle of the window.'),
        dict(frame=74, kind='click', box=MILLING_TAB, say='Click the Milling tab.', where='Top of the window, middle tab.'),
        dict(frame=75, kind='click', box=B(607, 267, 178, 46), say='Click Side.', where='Right of Edge.',
             good='Side drills into the outside diameter. Edge drills into the end face.'),
        dict(frame=76, kind='click', box=B(356, 377, 108, 124), say='Click Hole random with the C badge.', where='First tile, top left.',
             good='Two tiles are called Hole random. The C badge indexes the part with the C-axis; the Y badge moves the tool with the Y-axis.'),
        dict(frame=77, kind='click', box=INSERT_PROCESS, say='Click Insert process.', where='The blue button.',
             good='Drill is already ticked. Center and Tap are not.'),
        dict(frame=79, kind='type', box=B(366, 857, 164, 44), value='2', say='Type the start position: 2.', where='MACHINING CONDITION, the first field.',
             source='The demo enters 2 here.', unconfirmed=True, dims=['side'],
             good='The Guide calls this field "(radius value)". In the profile X was a diameter; here it is a radius.', hint='Type 2.'),
        dict(frame=81, kind='type', box=B(764, 743, 166, 44), value='15', say='Type the hole depth: 15.', where='Same row, the Cut depth field.',
             source='4 × Ø10, 15 deep on the drawing.', dims=['side'], hint='Type 15, the depth on the drawing.',
             good='Red outlines mark values Protona still needs. They turn blue once they are filled in.'),
        dict(frame=83, kind='click', box=B(366, 751, 168, 32), say='Click POSITION SETTING.', where='In the POSITION section.'),
        dict(frame=84, kind='type', box=B(413, 588, 118, 44), value='30', say='Type the base X: 30.', where='BASE row, the X field.',
             source='The holes start on the Ø60 surface. As a radius that is 30.', dims=['d60', 'side'],
             hint='This field wants the radius: half of Ø60 is 30.', good='Hole positions use radius values, unlike the profile. The Guide on the left says "(radius value)" for this field.'),
        dict(frame=86, kind='type', box=B(413, 672, 118, 44), value='-38', say='Type the hole position: -38.', where='HOLE row, the Z field.',
             source='38 from the face, toward the chuck.', dims=['z38'], hint='Toward the chuck, Z is negative. Type -38.'),
        dict(frame=87, kind='fill', box=B(545, 672, 118, 44), value='0', say='Click the C field. It is already 0.', where='Same row, right of Z.',
             source='The first hole is at C 0°.'),
        dict(frame=87, kind='click', box=B(270, 734, 915, 66), say='Click HOLE ADD for the next hole.', where='Below the hole rows.'),
        dict(frame=88, kind='fill', box=B(413, 757, 118, 44), value='-38', say='Click the Z field to fill in -38.', where='The new HOLE row.',
             source='All four holes sit at Z-38.'),
        dict(frame=89, kind='type', box=B(545, 757, 118, 44), value='90', say='Type the angle of the second hole: 90.', where='Same row, the C field.',
             source='Four holes evenly round the part: 360° ÷ 4 = 90° apart.', hint='Type 90: four holes, 90° apart.'),
        dict(frame=90, kind='click', box=B(270, 819, 915, 66), say='Click HOLE ADD.', where='Below the hole rows.'),
        dict(frame=91, kind='fill', box=B(413, 841, 118, 44), value='-38', say='Click Z to fill in -38.', where='The third HOLE row.'),
        dict(frame=92, kind='fill', box=B(545, 841, 118, 44), value='180', say='Click C to fill in 180.', where='Same row.'),
        dict(frame=93, kind='click', box=B(270, 988, 915, 36), say='Click HOLE ADD for the last hole.', where='Bottom of the list.'),
        dict(frame=94, kind='fill', box=B(413, 882, 118, 44), value='-38', say='Click Z to fill in -38.', where='The fourth HOLE row.'),
        dict(frame=95, kind='fill', box=B(545, 882, 118, 44), value='270', say='Click C to fill in 270.', where='Same row.'),
        dict(frame=96, kind='click', box=CLOSE, say='Click CLOSE.', where='Bottom right.'),
        dict(frame=99, kind='click', box=PILL(720), say='Click ▶ next to N30M91(SIDE C RANDOM DRILL).', where='Third process in the list.',
             good='The four holes take 03:08.'),
    ])

lesson(
    id='undo', num='6+', part=2, title='Fix a mistake: delete a process',
    blurb='Picked the wrong tile? Delete the process and start again.',
    goal='The demo once picked the wrong Hole random tile. You will delete that process.',
    partFrame=72,
    recap=['Opened the ⋮ menu of a process', 'Deleted the wrong process'],
    steps=[
        dict(frame=67, kind='look', box=B(340, 514, 330, 30), say='This process is the wrong one: FACE C instead of SIDE C.', where='The process header.',
             good='It came from the Hole random tile with the C badge on the Edge tab.'),
        dict(frame=69, kind='click', box=B(1156, 516, 30, 34), say='Click ⋮ at the right end of the header.', where='Three dots, right of the header.'),
        dict(frame=70, kind='click', box=B(1052, 565, 135, 30), say='Click Delete process.', where='The small menu.',
             good='The same menu has Edit comment and Copy to the end.'),
    ])

lesson(
    id='face-holes', num='7', part=2, title='Face holes with the Y-axis',
    blurb='Centre-drill and drill eight Ø4 holes in the end face.',
    goal='You will add centre drilling and drilling on the end face, place eight holes on a 10 mm grid and pick the drill.',
    partFrame=165,
    recap=['Added FACE Y RANDOM CENTER and FACE Y RANDOM DRILL in one Insert', 'Placed 8 holes on a ±10 mm grid', 'Picked the Ø4 drill and set the 20 mm depth', 'Times: 00:23 and 03:15'],
    steps=[
        dict(frame=105, kind='click', box=UPPER_PLUS, say='Click + under Upper.', where='Left column: the + just above the word Lower.'),
        dict(frame=73, kind='click', box=L_SPINDLE, say='Click L Spindle.', where='Middle of the window.'),
        dict(frame=106, kind='click', box=MILLING_TAB, say='Click the Milling tab.', where='Top of the window.'),
        dict(frame=107, kind='click', box=B(744, 526, 109, 124), say='Click Hole random with the Y badge.', where='Edge tab, second row, last tile.',
             good='The holes are off the centre line, so the tool moves in Y. Picking the C tile here is the mistake in lesson 6+.'),
        dict(frame=108, kind='look', box=B(606, 458, 110, 74), say='Tick Center as well as Drill.', where='InsertProcess.',
             good='Center is not ticked on this tile by default. With it ticked, one Insert makes a centre-drilling process before the drill.'),
        dict(frame=108, kind='click', box=INSERT_PROCESS, say='Click Insert process.', where='The blue button.'),
        dict(frame=110, kind='fill', box=B(366, 858, 166, 44), value='2', say='Click the start position to fill in 2.', where='Centre drill, MACHINING CONDITION.',
             source='Demo setting: start 2 mm clear of the face.'),
        dict(frame=113, kind='fill', box=B(764, 743, 166, 44), value='1', say='Click Cut depth to fill in 1.', where='Same row.',
             source='Demo setting: a 1 mm centre spot.'),
        dict(frame=115, kind='click', box=B(366, 704, 168, 32), say='Click POSITION SETTING.', where='Centre drill, POSITION section.'),
        dict(frame=118, kind='type', box=B(413, 672, 118, 44), value='10', say='Type the first hole X: 10.', where='HOLE row, the X field.',
             source='The holes sit on a 10 mm grid around the centre (end view).', dims=['face'],
             good='The Guide says "(radius value)": X is measured from the centre.', hint='Type 10.'),
        dict(frame=120, kind='type', box=B(545, 672, 118, 44), value='-10', say='Type the first hole Y: -10.', where='Same row, the Y field.',
             source='One grid step below the centre.', dims=['face'], hint='Type -10.'),
        dict(frame=120, kind='click', box=B(270, 735, 915, 66), say='Click HOLE ADD. The other seven holes fill in.', where='Below the hole rows.', after=136,
             good='The other holes are (0,-10), (-10,-10), (-10,0), (-10,10), (0,10), (10,10) and (10,0), entered the same way.'),
        dict(frame=136, kind='click', box=CLOSE, say='Click CLOSE.', where='Bottom right.'),
        dict(frame=139, kind='look', box=B(362, 978, 155, 24), exact=True, say='The drill reuses the same eight positions.', where='Drill, POSITION section: "Settings are linked."'),
        dict(frame=140, kind='fill', box=B(366, 857, 166, 44), value='2', say='Click the drill start position to fill in 2.', where='Drill, MACHINING CONDITION.',
             source='Demo setting, same as the centre drill.'),
        dict(frame=145, kind='click', box=B(366, 615, 166, 44), say='Click the Tool field to pick the drill.', where='Drill, PREPARE section.'),
        dict(frame=146, kind='click', box=B(54, 611, 1100, 33), focus=B(54, 220, 1100, 430), say='Click tool 11: Drill, radius 2.', where='The tool table, row 11.',
             good='Radius 2 is a Ø4 drill, as on the drawing.'),
        dict(frame=147, kind='click', box=B(1010, 838, 52, 30), say='Click OK.', where='Bottom right of the table.'),
        dict(frame=152, kind='type', box=B(764, 743, 166, 44), value='20', say='Type the drill depth: 20.', where='Drill, the Cut depth field.',
             source='8 × Ø4, 20 deep on the drawing.', dims=['face'], hint='Type 20.'),
        dict(frame=156, kind='click', box=PILL(769), say='Click ▶ next to the centre-drilling process.', where='N40M91(FACE Y RANDOM CENTER).'),
        dict(frame=160, kind='click', box=PILL(817), say='Click ▶ next to the drilling process.', where='N50M91(FACE Y RANDOM DRILL).'),
        dict(frame=162, kind='look', box=PILL(817), say='Centre drilling takes 00:23 and drilling 03:15.', where='The times next to ▶.'),
    ])

lesson(
    id='transfer', num='8', part=2, title='Hand the part to the R spindle',
    blurb='Add the transfer so the right spindle takes the part for the back side.',
    goal='You will add a simple transfer on the lower turret and describe both chucks in easy setup.',
    partFrame=186,
    recap=['Added a Simple transfer from the Lower +', 'Filled in easy setup for the left (LSP) and right (RSP) chucks', 'Picked a tool for the transfer', 'TRANSFER #09 now appears on both turrets'],
    steps=[
        dict(frame=165, kind='click', box=LOWER_PLUS_BOX, say='Click + under Lower.', where='Left column, bottom.',
             good='You add the transfer from the lower turret. Protona then puts it in both turret programs, so they meet at the hand-over.'),
        dict(frame=166, kind='click', box=R_SPINDLE, say='Click R Spindle.', where='Middle of the window.'),
        dict(frame=167, kind='click', box=B(660, 220, 72, 33), say='Click the Other tab.', where='Top of the window, right tab.'),
        dict(frame=168, kind='click', box=B(485, 377, 110, 124), say='Click Simple.', where='Transfer tab, middle tile.',
             good='Simple hands the part from the left spindle to the right one. Cut off and LR Grip are other ways to transfer.'),
        dict(frame=169, kind='click', box=INSERT_PROCESS, say='Click Insert process.', where='The blue button.',
             good='CAxis OFF and Work pusher ON are the defaults.'),
        dict(frame=170, kind='fill', box=B(266, 635, 452, 44), value='86', say='Click Sticking Length to fill in 86.', where='easy setup, LSP side.',
             source='Demo setting for this bar and chuck.',
             good='Sticking length is the distance from the end of the chuck jaws to the end face of the material.'),
        dict(frame=174, kind='fill', box=B(500, 696, 218, 44), value='100', say='Click Chuck Length to fill in 100.', where='LSP, right of Chuck.',
             source='Demo setting: spindle end to chuck face.'),
        dict(frame=175, kind='fill', box=B(266, 757, 452, 44), value='16', say='Click Jaw Length to fill in 16.', where='LSP, bottom row.',
             source='Demo setting.', good='With a collet chuck, the Guide says to enter 0.'),
        dict(frame=177, kind='fill', box=B(735, 635, 452, 44), value='40', say='Click Chucking Width to fill in 40.', where='easy setup, RSP side.',
             source='Demo setting: how much of the part the right chuck grips.'),
        dict(frame=179, kind='click', box=B(735, 696, 218, 44), say='Click the RSP Chuck list.', where='RSP, second row.'),
        dict(frame=180, kind='click', box=B(740, 853, 150, 28), say='Click KITAGAWA.', where='The chuck makers list.'),
        dict(frame=181, kind='click', box=B(876, 602, 186, 28), say='Click KITAGAWA-B206-D51.', where='Top of the model list.',
             good='Picking a chuck from the list fills in its chuck length.'),
        dict(frame=183, kind='fill', box=B(735, 757, 452, 44), value='40', say='Click Jaw Length to fill in 40.', where='RSP, bottom row.',
             source='Demo setting.'),
        dict(frame=185, kind='click', box=B(1046, 914, 112, 42), say='Click APPLY.', where='Bottom right.',
             good='Protona adds TRANSFER #09 to both turrets, so the two programs meet at the hand-over.'),
        dict(frame=188, kind='click', box=B(762, 668, 168, 44), say='Click the red Tool field: the transfer needs a tool too.', where='PREPARE, in the lower transfer process.'),
        dict(frame=190, kind='click', box=B(54, 267, 1100, 26), say='Click tool 1, as the demo does.', where='First row of the table.'),
        dict(frame=190, kind='click', box=B(1010, 838, 52, 30), say='Click OK.', where='Bottom right of the table.'),
    ])

lesson(
    id='back-side', num='9', part=2, title='Turn the back side',
    blurb='Rough the back of the part on the right spindle.',
    goal='You will add roughing on the right spindle and draw the short back-side profile. The back-side values (X90, C2, Z25) are the demo\'s; they are not on the sample drawing.',
    partFrame=228,
    recap=['Added O.D. Rough on the R spindle, lower turret', 'Drew the back-side profile: X90 with C2, Z25, up to X104', 'Roughing takes 01:35', 'The whole part is now programmed'],
    steps=[
        dict(frame=193, kind='click', box=LOWER_PLUS_BOX, say='Click + under Lower.', where='Left column, bottom.'),
        dict(frame=194, kind='click', box=R_SPINDLE, say='Click R Spindle.', where='Middle of the window.'),
        dict(frame=195, kind='click', box=B(355, 376, 110, 130), exact=True, say='Click Turning.', where='First tile.'),
        dict(frame=196, kind='click', box=B(608, 500, 90, 32), say='Untick Finish.', where='InsertProcess, second box.', unconfirmed=True,
             good='Only roughing is needed on the back side in this demo.'),
        dict(frame=196, kind='click', box=INSERT_PROCESS, say='Click Insert process.', where='The blue button.'),
        dict(frame=199, kind='fill', box=B(964, 781, 166, 44), value='1', say='Click the red Allowance field to fill in 1.', where='FACING, right end.',
             source='Demo setting: 1 mm left on the face.', good='Red means Protona still needs this value.'),
        dict(frame=203, kind='click', box=B(365, 852, 225, 35), exact=True, say='Click PROCESS SHAPE SETTING.', where='In the TURNING section.'),
        dict(frame=206, kind='click', box=B(679, 681, 115, 33), exact=True, say='Click Chamfer.', where='The Corner list on the START row.'),
        dict(frame=207, kind='fill', box=F(824, 586), value='2', say='Click Amount to fill in 2.', where='START row, the Amount field.',
             source='A C2 chamfer on the back edge.'),
        dict(frame=208, kind='click', box=ADD_LINE(668), say='Click LINE.', where='The add row.'),
        dict(frame=209, kind='click', box=PAD(393, 'e'), say='Click the → arrow.', where='The direction pad.',
             good='On the right spindle the part faces the other way, so this line runs to the right.'),
        dict(frame=210, kind='fill', box=F(561, 667), value='25', say='Click Z to fill in 25.', where='The new LINE row.',
             source='Back-side values come from the demo, not from the drawing.'),
        dict(frame=213, kind='fill', box=F(430, 586), value='90', say='Click the START X field to set it to 90.', where='START row, the X field.',
             source='The demo typed 80 here at first and corrected it. Any value can be changed later.'),
        dict(frame=214, kind='click', box=ADD_LINE(754), say='Click LINE.', where='The add row.'),
        dict(frame=215, kind='click', box=PAD(476, 'n'), say='Click the ↑ arrow.', where='The direction pad.'),
        dict(frame=216, kind='fill', box=F(430, 756), value='104', say='Click X to fill in 104.', where='The new LINE row.',
             source='Up past the Ø100 stock, as on the front side.'),
        dict(frame=221, kind='click', box=CLOSE, say='Click CLOSE.', where='Bottom right.'),
        dict(frame=225, kind='click', box=PILL(987), say='Click ▶ next to N10M441(O.D. ROUGH).', where='Last process in the list.'),
        dict(frame=229, kind='look', box=PILL(987), say='Back-side roughing takes 01:35.', where='The time next to ▶.'),
    ])

# ---------------------------------------------------------------------------
# Part 3: balance the turrets
# ---------------------------------------------------------------------------
WAITING_INSERT = B(379, 972, 156, 36)
INSERT_BTN = B(903, 968, 92, 38)

lesson(
    id='balance', num='10', part=3, title='Move a process and add wait codes',
    blurb='See each turret\'s time, move the finish to the lower turret and add wait codes.',
    goal='You will open the PROCESS screen, move the finishing pass to the lower turret by drag and drop, and add two wait codes.',
    partFrame=239,
    recap=['Read each turret\'s total machining time on the PROCESS screen', 'Dragged O.D. Finish to the lower turret: Upper\'s own time went from 16:29 to 13:46', 'Added wait codes M100 and M101'],
    steps=[
        dict(frame=229, kind='click', box=B(20, 158, 44, 40), say='Click the PROCESS icon.', where='Left edge, third icon from the top.'),
        dict(frame=230, kind='click', box=B(876, 972, 140, 36), say='Click CHANGE VIEW.', where='Bottom row of buttons, right end.'),
        dict(frame=231, kind='look', box=B(204, 154, 190, 40), say='The upper turret on the L spindle has 16:29 of machining.', where='Top of the L spindle column.',
             good='This is that turret\'s total machining time, not the cycle time.'),
        dict(frame=232, kind='drag', box=B(182, 302, 220, 40), to=B(412, 250, 222, 98), say='Drag N20 (O.D. FINISH) across to the Lower lane.', where='Press on N20, move into the Lower lane beside it and let go. Or click N20, then the Lower lane.',
             good='Protona rewrites the G- and M-codes for the other turret when you move a process.'),
        dict(frame=233, kind='look', box=B(198, 154, 438, 40), say='Upper\'s own time is down to 13:46. Lower now has the 02:43 finish.', where='Top of the L spindle column.'),
        dict(frame=233, kind='click', box=WAITING_INSERT, say='Click WAITING INSERT.', where='Bottom row of buttons.'),
        dict(frame=234, kind='look', box=B(688, 958, 196, 46), say='The wait code is already filled in: 100.', where='Bottom of the screen.'),
        dict(frame=234, kind='click', box=B(508, 257, 32, 32), say='Click the ⊕ above N20 in the Lower lane.', where='Lower lane, L spindle.',
             good='A wait needs one ⊕ in each turret. The one in the Upper lane, under N10, is already picked (yellow).'),
        dict(frame=235, kind='click', box=INSERT_BTN, say='Click INSERT.', where='Bottom right.'),
        dict(frame=236, kind='click', box=WAITING_INSERT, say='Click WAITING INSERT again.', where='Bottom row of buttons.'),
        dict(frame=237, kind='click', box=B(276, 458, 32, 32), say='Click the ⊕ under M100(WAIT) in the Upper lane.', where='Upper lane, L spindle.',
             good='This one is 101: Protona counts up for you.'),
        dict(frame=237, kind='click', box=B(507, 557, 32, 32), say='Now click the ⊕ under N20 in the Lower lane.', where='Lower lane, L spindle.'),
        dict(frame=238, kind='click', box=INSERT_BTN, say='Click INSERT.', where='Bottom right.'),
        dict(frame=239, kind='look', box=B(182, 312, 604, 128), say='Both wait codes are in: M100 and M101.', where='The two bars across the lanes.',
             good='A wait code makes each turret stop until the other reaches the same code. Where you put the waits decides what can run at the same time.'),
    ])
