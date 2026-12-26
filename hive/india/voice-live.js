(function(){var L='/bizzingindia.com/',H=new URL('voice/',location.href).pathname;function to(u){var x;try{x=new URL(u,location.href)}catch(e){return u}return x.origin===location.origin&&x.pathname.indexOf(H)===0?L+'voice/'+x.pathname.slice(H.length)+x.search:u}
var A=window.Audio;window.Audio=function(s){return s===undefined?new A():new A(to(s))};window.Audio.prototype=A.prototype;
var d=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'src');Object.defineProperty(HTMLMediaElement.prototype,'src',{configurable:true,enumerable:true,get:d.get,set:function(v){d.set.call(this,to(v))}});
var f=window.fetch;window.fetch=function(u,o){return f.call(window,typeof u==='string'?to(u):u,o)}})();
