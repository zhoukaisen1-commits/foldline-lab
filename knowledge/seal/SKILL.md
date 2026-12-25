# FL17S · Applied sticker

An operator adds the opaque sticker after folding. The sticker can drift by 0.8 mm along each panel axis, independently of ink placement. A print shift to the right can coincide with a sticker shift to the left.

折好后再贴不透明标签。标签沿两个方向各可偏移 0.8 毫米。印刷向右偏时，标签可能同时向左偏。

This synthetic Kite 17 sleeve ticket uses tenths of a millimetre. The drawing starts at the top left of the folded front panel. X increases right and Y increases down. Bounds are [left, top, width, height]. The four copy insets are [left crease, top cut, right crease, bottom cut]. The print can shift by 0.6 mm per axis. Retain at least 2.0 mm of background beyond both cuts and 2.0 mm of axis-aligned clearance between the copy and the roundel's rectangular reserve at every allowed offset. Equality passes. Treat this job as a layout exercise only.

Ticket data
```json
{"id":"FL17S","unit":"0.1mm","panel":[880,1160],"insets":[40,36,40,36],"print":[6,6],"overhang":20,"gap":20,"marks":[{"box":[604,718,210,200],"mode":"independent","drift":[8,8]}]}
```

Use this ticket only for an exact job ID match. Check the physical job docket if the ID or attachment method is missing. Copy and background rectangles come from the drawing, never from a search guess.
