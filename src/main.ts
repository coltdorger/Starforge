import './ui/start.css'

document.body.innerHTML=`<main class="start">
<section><div class="eyebrow">CHAPTER 01　 /　 DEFENSE OF EARTH</div>
<h1>STARFORGE</h1>
<p>120 days to prepare. Steer your nation, draw your fronts and bring down three fleets in orbit.</p>
<div class="routes">
<a id="opsEarth" href="?map=provinces&command=unified"><span>01</span><div>Unified Earth<small>Command all 264 divisions from Geneva</small></div> →</a>
<a id="opsUS" href="?map=provinces&command=president"><span>02</span><div>US President<small>Lead 76 divisions alongside allied armies</small></div> →</a>
<a id="atlantic" href="?map=provinces&command=unified&scenario=atlantic"><span>03</span><div>Atlantic · Plans<small>Rehearse a withdrawal and counterattack in France</small></div> →</a>
</div>
<a href="?map=provinces" id="provinceMap">Explore the atlas　↗</a>
<small>Each mode resumes its own campaign and brings forward saves from the previous build. Lose the war and you can fight on under occupation. Export or import saves under Settings.</small>
</section></main>`
