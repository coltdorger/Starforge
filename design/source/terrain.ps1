$ErrorActionPreference='Stop'
New-Item -ItemType Directory -Force node_modules/terrain | Out-Null
foreach($x in 14..20){
  foreach($y in 7..14){
    $path="node_modules/terrain/$x-$y.png"
    if(!(Test-Path $path)){Invoke-WebRequest "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/5/$x/$y.png" -OutFile $path -MaximumRetryCount 3}
  }
}
