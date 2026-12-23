  vec2 offset = p - garden.xy;
  vec2 plot = mat2(garden.z, -garden.w, garden.w, garden.z) * offset;
  vec2 bed = abs(plot);
  float radius = length(bed);
  float boundary = -100.;
  for (int i=0; i<GARDEN_SIDES; i++) boundary = max(boundary,dot(borders[i],vec3(plot,1.)));
  float axis = min(bed.x,bed.y);
  #ifdef MEMORIAL_GARDEN
    float path = min(axis,abs(radius-4.8));
  #else
    float path = min(axis,min(abs(radius-pathRadius),abs(radius-3.9)));
  #endif
  float edge = path + (dust-.5)*.14 + (clods-.5)*.16;
  float planted = smoothstep(1.19,1.41,edge);
  float insideBed = 1.-smoothstep(-.14,.08,boundary);
  float threshold = (1.-smoothstep(-.4,5.8,boundary+drift.y*.72))*
                    (1.-smoothstep(.84,1.65,axis+drift.x*.26));
  float worn = max(threshold,insideBed*(1.-planted));
  vec3 earth = mix(vec3(.157,.109,.068),vec3(.119,.151,.056),smoothstep(.26,.81,patches+.32*drift.y));
  #ifdef MEMORIAL_GARDEN
    float field = 0.;
    sand = mix(sand,earth,insideBed);
  #else
  float sparse = smoothstep(7.,11.,-plot.x) * smoothstep(3.,7.,-plot.y) * smoothstep(15.,18.,radius);
  earth = mix(earth,vec3(.351,.258,.165),sparse*(.64+.25*dust));
  worn *= 1.-.55*sparse;
  float field = (1.-smoothstep(20.6,21.5,abs(plot.y+5.5))) * smoothstep(46.7,47.5,-plot.x) * (1.-smoothstep(82.,96.,-plot.x));
  sand = mix(sand,vec3(.31,.237,.149),field*(.71+.17*clods));
  float rows = abs(fract((plot.x+drift.y*.35)*.54)-.5);
  sand *= 1. - field*(.09+.17*patches)*smoothstep(.22,.49,rows);
  sand = mix(sand,earth,insideBed);
  vec2 nursery = abs(plot - vec2(9.5,56.25));
  float soil = 1.-smoothstep(-.4,.36,max(nursery.x-15.,nursery.y-10.75)+drift.x*.23);
  float bedRow = smoothstep(.65,1.5,min(nursery.y,abs(plot.x-7.5)));
  sand = mix(sand,mix(vec3(.57,.45,.32),vec3(.154,.129,.068),bedRow),soil*(.91+.07*cos(plot.x*2.17)));
  #endif
  vec2 court = mat2(mosque.z, -mosque.w, mosque.w, mosque.z) * (p - mosque.xy);
  float border = max(abs(court.y-11.3)-3.1,min(abs(court.x+3.),abs(court.x-16.))-6.);
  float gate = abs(court.x - 7.45 + .13*(court.y-8.) + drift.x*.76);
  float approach = (1.-smoothstep(.65,2.6,gate+drift.y*.43))*(1.-smoothstep(6.,14.,abs(court.y-17.)));
  sand = mix(sand,vec3(.563,.445,.304),max(approach,road));
  float walk = smoothstep(-.08,.24,boundary) * (1.-smoothstep(2.1,3.1,boundary+drift.x*.72));
  float scuff = smoothstep(.18,.8,patches+.45*drift.y+.18*(dust-.5));
  sand = mix(sand,vec3(.61,.485,.337),walk*(.64+.29*scuff));
  sand = mix(sand,vec3(.642,.516,.366),worn*(.84+.16*scuff));
  sand = mix(sand,earth,1.-smoothstep(-.21,.1,border));
