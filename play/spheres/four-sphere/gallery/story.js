// Each shot has a duration, plate, animation, heading, visual cue and voice-over.
// This is also the source for the printable narration. Run node export.cjs to refresh it.
const portraits = [
  ['e1','E','The first building block','Four bars pair eight faces. Four caps close the remaining boundaries.'],
  ['e2','E # E','One join','Remove a small ball from each copy of E. Match the two exposed boundaries.'],
  ['e3','E # E # E','Two joins','Add a third copy. Every new copy gives another smooth structure.'],
  ['y1','Y₁','The first knot group','Two knot inputs can change a building block. Y₁ groups selected blocks into a sum.'],
  ['y2','Y₂','A disjoint group','Y₂ uses a separate list of blocks. The color marks the list, not a specific knot.'],
  ['x','X','Alpöge–Claude','After identifying two sheets, change which loop bounds a disk. Follow the gold line.']
];
const shots = [
  [14,'e1','still','What makes a sphere exotic?',
    'Open on the finished E. Read the picture as an assembly diagram.',
    'Think of a perfectly good map for finding your way around. Now ask if you can also use it to do calculus, in both directions. For an exotic sphere every possible map to the ordinary sphere fails that second test.'],
  [12,'e1','faces','Find the eight faces',
    'Strip away the colored parts. Count the eight dark sockets on the pale core.',
    'An ordinary sphere has two directions to move on its surface. Here we have four. The pale ball stands for a piece of this four-dimensional world. Each dark spot stands for a three-dimensional face.'],
  [13,'e1','bars','Pair the faces',
    'Attach A, B, C and D′ in order. The pairs are 0–1, 2–6, 3–5 and 4–7.',
    'Join the spots two at a time. Each bridge represents a four-dimensional piece called a bar. The way the bridges fit matters. Even after the last bridge goes on, there are four openings.'],
  [14,'e1','fill','Fill a circle with a disk',
    'Each gold ring marks a cap. Two coordinates choose the hoop and two locate a point inside its disk.',
    'Picture a wire hoop. Stretch a soap film across it and a loop can slide inwards to a point. Here we do that for a whole family of hoops at each opening. Each gold ring stands for one finished cap.'],
  [19,'e1','still','Two separate tests',
    'The two tests ask whether this is a sphere topologically and whether it matches the ordinary sphere smoothly.',
    'After the caps go on, every loop can shrink. More work shows the space is topologically a sphere. Now count solutions of differential equations, with plus and minus signs. On the ordinary sphere they cancel. Here they don’t.'],
  [14,'e2','join','Join two copies',
    'Move the two copies together. The gold collar marks the joined S³ boundaries.',
    'Try it first with two hollow globes. Cut a disk from each surface and sew the rims together. You still have a sphere. In four dimensions we cut out open four-balls and join their three-sphere boundaries.'],
  [11,'e2','still','Read the # sign',
    'Hold on E # E. Read the symbol aloud as “connected sum.”',
    'Two copies, one join, one connected space. The symbol between the two E’s means connected sum. The neck is just a reminder of the operation. You could redraw it much thinner.'],
  [12,'e3','still','Could the list repeat?',
    'Compare one copy with three. Assume for a moment that they match smoothly and preserve orientation.',
    'Suppose one copy matched three smoothly, preserving orientation. Add two copies to both sides. Three would match five. Do it again, and five would match seven. One coincidence would force infinitely many.'],
  [15,'e3','count','Why every copy counts',
    'Keep the three-copy example in view. Advance the hypothetical list 1, 3, 5, 7, …',
    'The signed count is a polynomial in the number of copies. It changes between zero copies and one, so it cannot take a single value infinitely often. The same argument works for any gap. The paper also rules out a match that reverses orientation.'],
  [14,'y1','still','Change the ingredients',
    'Replace two plain bars with coral knot symbols. Show a representative ingredient of Y₁.',
    'Here’s another way to get infinitely many spheres. This time, change the bars themselves. Imagine drilling two parallel knotted tunnels through a lump of clay. Take the remaining clay times a circle. That makes a knot bar.'],
  [13,'y1','still','What does the subscript mean?',
    'Hold the coral symbol. It labels a group, with no specified number of summands.',
    'Two knot bars, two fixed bars and four caps complete each new building block. The authors join selected blocks into a sum called Y one. The subscript names the group. It tells us nothing about its size.'],
  [15,'y2','still','Compare the lists',
    'Switch to violet. Contrast the labels {1} and {2}. Neither the color nor the drawn crossings specify the actual knots.',
    'Y two uses a separate list of ingredients. The separation theorem distinguishes sums that share no group labels. So Y one and Y two are smoothly different. Compare Y one with two copies of itself, though, and that test gives no answer.'],
  [13,'swap','swap','Start with two sheets',
    'Switch to the Alpöge–Claude construction. Use two globes for the copies and gold for the fixed torus.',
    'Start afresh with two copies. Pair their faces and close the remaining openings. Now swap the copies. Most points move to a partner, but a whole doughnut-shaped surface stays exactly where it was.'],
  [12,'swap','fold','Identify exchanged points',
    'Bring the two symbols together. Look across the fixed surface. The angle doubles while the two points merge.',
    'Imagine two opposite hands of a clock. Give them a half turn. They’ve traded places. If we count them as one pair, we’re already back where we started. We merge partners this way all along the doughnut.'],
  [12,'x','rim','Find the old rim',
    'Hold one of the three boundary coordinates fixed. Trace the small circle μ on the remaining torus.',
    'Cut out a thick layer around the doughnut. Think of slicing a bagel across the tube. The edge of the cut is a little circle. That’s the old rim of a disk.'],
  [14,'x','wind','Give the disk a new rim',
    'Look for one continuous loop. Dashes continue the line across the far side.',
    'Trace the new rim in gold. It winds three times around the tube while going once backward around the big hole. Glue the layer back so this single loop now bounds the disk.'],
  [23,'x','still','What can we conclude?',
    'Hold the completed winding. Compare X with E in the gallery.',
    'Suppose X matched the ordinary sphere smoothly. That would let us compare their geometries. Two calculations would give incompatible answers for the same number. It must be zero, and it cannot be zero. So the match cannot exist. Could X match E? We still don’t know from these tests.']
];
const references = [
  ['E · core, bars and fillings','https://github.com/openai/math/blob/main/preprints/The-exact-Yamabe-invariant-of-an-exotic-four-sphere-December-4-2026/build/E-topology.tex#L1-L141'],
  ['Connected sums · distinct powers and disjoint groups','https://github.com/openai/math/blob/main/preprints/The-connected-sum-monoid-of-smooth-homotopy-four-spheres-December-4-2026/build/M-intro.tex#L47-L131'],
  ['Monopole degrees · the polynomial argument','https://github.com/openai/math/blob/main/preprints/Polynomial-monopole-degrees-and-infinitely-many-exotic-four-spheres-December-4-2026/build/D-intro.tex#L133-L145'],
  ['Knot bars · the input spheres','https://github.com/openai/math/blob/main/preprints/Exotic-four-spheres-detected-by-Khovanov-homology-December-4-2026/build/X-head.tex#L18-L49'],
  ['Alpöge–Claude · outline, §§ 2.7–2.9, Figure 5 and Remark 6.6','https://github.com/manolesc/ExoticFourSphere/blob/main/outline.pdf']
];
const stamp = t => Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const duration = shots.reduce((time,shot)=>{shot.start=time;return time+shot[0]},0);
if(typeof module!=='undefined') module.exports={portraits,shots,stamp,duration,references};
