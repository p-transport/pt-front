# The map is rendered as live SVG, not canvas

The rebuild was first described as "routes drawn in canvas". The map drawing has about 550 shapes, which is small enough to put in the page as real SVG elements with our own pan and zoom, so we render it as SVG and drop Leaflet. Each segment and place is then an element that can be styled, tapped, focused by keyboard and read by a screen reader, and the drawing stays sharp at every zoom level. Canvas would mean building hit-testing and accessibility by hand, with no visible gain at this size.

The public site and the map editor share one rendering module, so what is edited is what goes live. Revisit this only if the drawing grows by an order of magnitude or pan and zoom measurably stutter on a mid-range phone.
