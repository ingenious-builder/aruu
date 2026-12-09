((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,A,C={byl:function byl(d){this.a=0
this.b=d},arT:function arT(d){this.a=0
this.b=d}},D
J=c[1]
B=c[0]
A=c[2]
C=a.updateHolder(c[32],C)
D=c[58]
C.byl.prototype={
I(d,e){var y,x,w,v,u,t,s=this,r=e.length
if(r===0)return
y=s.a+r
x=s.b
w=x.length
if(w<y){v=y*2
if(v<1024)v=1024
else{u=v-1
u|=A.f.X(u,1)
u|=u>>>2
u|=u>>>4
u|=u>>>8
v=((u|u>>>16)>>>0)+1}t=new Uint8Array(v)
A.N.f0(t,0,w,x)
s.b=t
x=t}A.N.f0(x,s.a,y,e)
s.a=y},
wu(){var y=this
if(y.a===0)return $.aFO()
return new Uint8Array(B.bY(J.dS(A.N.gab(y.b),y.b.byteOffset,y.a)))},
gv(d){return this.a}}
C.arT.prototype={
I(d,e){this.b.push(e)
this.a=this.a+e.length},
bqR(){var y,x,w,v,u,t,s,r=this,q=r.a
if(q===0)return $.aFO()
y=r.b
x=y.length
if(x===1){w=y[0]
r.a=0
A.e.a6(y)
return w}w=new Uint8Array(q)
for(v=0,u=0;u<y.length;y.length===x||(0,B.D)(y),++u,v=s){t=y[u]
s=v+t.length
A.N.f0(w,v,s,t)}r.a=0
A.e.a6(y)
return w},
wu(){var y,x,w,v,u,t,s=this.a
if(s===0)return $.aFO()
y=new Uint8Array(s)
for(s=this.b,x=s.length,w=0,v=0;v<s.length;s.length===x||(0,B.D)(s),++v,w=t){u=s[v]
t=w+u.length
A.N.f0(y,w,t,u)}return y},
gv(d){return this.a}}
var z=a.updateTypes([]);(function inheritance(){var y=a.inheritMany
y(B.Y,[C.byl,C.arT])})();(function constants(){D.nK=new B.H(62116,"MaterialIcons",!1)})();(function lazyInitializers(){var y=a.lazyFinal
y($,"daC","aFO",()=>B.A2(0))})()};
(a=>{a["P3EIy5L+kKrwWRabKVfa9g97uf0="]=a.current})($__dart_deferred_initializers__);