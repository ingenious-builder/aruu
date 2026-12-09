((a,b)=>{a[b]=a[b]||{}})(self,"$__dart_deferred_initializers__")
$__dart_deferred_initializers__.current=function(a,b,c,$){var J,B,A,C={bCM:function bCM(d){this.a=0
this.b=d},at2:function at2(d){this.a=0
this.b=d}},D
J=c[1]
B=c[0]
A=c[2]
C=a.updateHolder(c[32],C)
D=c[61]
C.bCM.prototype={
J(d,e){var y,x,w,v,u,t,s=this,r=e.length
if(r===0)return
y=s.a+r
x=s.b
w=x.length
if(w<y){v=y*2
if(v<1024)v=1024
else{u=v-1
u|=A.f.a_(u,1)
u|=u>>>2
u|=u>>>4
u|=u>>>8
v=((u|u>>>16)>>>0)+1}t=new Uint8Array(v)
A.O.fa(t,0,w,x)
s.b=t
x=t}A.O.fa(x,s.a,y,e)
s.a=y},
wV(){var y=this
if(y.a===0)return $.aHa()
return new Uint8Array(B.c_(J.dY(A.O.gab(y.b),y.b.byteOffset,y.a)))},
gA(d){return this.a}}
C.at2.prototype={
J(d,e){this.b.push(e)
this.a=this.a+e.length},
btw(){var y,x,w,v,u,t,s,r=this,q=r.a
if(q===0)return $.aHa()
y=r.b
x=y.length
if(x===1){w=y[0]
r.a=0
A.e.a5(y)
return w}w=new Uint8Array(q)
for(v=0,u=0;u<y.length;y.length===x||(0,B.D)(y),++u,v=s){t=y[u]
s=v+t.length
A.O.fa(w,v,s,t)}r.a=0
A.e.a5(y)
return w},
wV(){var y,x,w,v,u,t,s=this.a
if(s===0)return $.aHa()
y=new Uint8Array(s)
for(s=this.b,x=s.length,w=0,v=0;v<s.length;s.length===x||(0,B.D)(s),++v,w=t){u=s[v]
t=w+u.length
A.O.fa(y,w,t,u)}return y},
gA(d){return this.a}}
var z=a.updateTypes([]);(function inheritance(){var y=a.inheritMany
y(B.Y,[C.bCM,C.at2])})();(function constants(){D.o8=new B.G(62116,"MaterialIcons",!1)})();(function lazyInitializers(){var y=a.lazyFinal
y($,"dhU","aHa",()=>B.Aw(0))})()};
(a=>{a["W4M6fDhnAprrBahjl6e42uwgDc0="]=a.current})($__dart_deferred_initializers__);