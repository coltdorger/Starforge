$ErrorActionPreference='Stop'
New-Item -ItemType Directory -Force node_modules/terrain4 | Out-Null
0..255 | ForEach-Object -Parallel {
  $x=[math]::Floor($_/16)
  $y=$_%16
  $p="node_modules/terrain4/$x-$y.png"
  if(!(Test-Path $p)){Invoke-WebRequest "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/4/$x/$y.png" -OutFile $p -MaximumRetryCount 2 -TimeoutSec 25}
} -ThrottleLimit 8
