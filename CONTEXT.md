# PublicTransport.is

An interactive map of scheduled public transport in Iceland, where a traveller finds which routes serve a place, who runs them and where to book.

## Language

### The network

**Place** (IS: staður):
A named location on the map that one or more routes serve, such as a town, an airport or a highland stop.
_Avoid_: Marker, stop, hotspot

**Route** (IS: leið):
One scheduled service run by one operator, serving an ordered list of places.
_Avoid_: Line, trip, tour

**Operator** (IS: rekstraraðili):
The company that runs a route and sells its tickets.
_Avoid_: Provider, company, carrier

**Service type**:
The kind of service an operator runs, as the printed sheet groups them: scheduled public buses, scheduled tourist buses, passenger boats, scheduled ferries, domestic flights and airport or Blue Lagoon transfers. It carries the season and whether pre-booking is needed.
_Avoid_: Category, provider type; "mode" for a service type (a mode is the kind of vehicle)

**Mode**:
The kind of vehicle a route runs: bus, ferry, car ferry or flight. The map's filter switches modes on and off, with ferry and car ferry under one choice.
_Avoid_: Service type, transport type, vehicle

**Region** (IS: landshluti):
One of the eight parts of the country a place belongs to, such as Westfjords or Highlands.
_Avoid_: Area, zone; also "region" in the old admin sense of a place's click polygon

### The map

**Segment**:
One drawn line between two points on the map, carrying one or more routes.
_Avoid_: Line, path, leg

**Map drawing**:
The schematic diagram of Iceland and its routes, in the style designed by Ingi Gunnar Jóhannsson. It is made of segments, places and their labels over a fixed background of coastline and glaciers.
_Avoid_: Basemap, tiles, background

**Map editor**:
The tool in which Andreas changes the network part of the map drawing: segments, places, labels, route badges and notes.
_Avoid_: Marker Map, admin map

**Print export**:
A vector file of the map drawing alone, in one language, that Andreas finishes for print in Illustrator.
_Avoid_: Operator map (that is the printed sheet as a whole)

### TourDesk

**Ticket**:
Something TourDesk sells that a traveller books on TourDesk's own site, named by its id in the form `activityId-providerId`, such as `15501-1`. A route's tickets are the ones listed on it in WordPress, and they ride that route.
_Avoid_: Activity, product, booking

**Tour**:
A ticket that is not a route's own, shown because it starts near a place: a whale watch, a glacier walk, a day trip.
_Avoid_: Excursion, activity; "tour" for a route

**Pick**:
A ticket chosen by hand to show as a tour for a place, a region or the whole site. A place shows its picks first, its nearest tours when it has none, then its region's picks and the site's.
_Avoid_: Featured tour, recommendation
