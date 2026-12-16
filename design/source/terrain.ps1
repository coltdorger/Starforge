$ErrorActionPreference='Stop'
New-Item -ItemType Directory -Force node_modules/terrain6 | Out-Null
foreach($x in 28..40){
  foreach($y in 15..28){
    $path="node_modules/terrain6/$x-$y.png"
    if(!(Test-Path $path)){Invoke-WebRequest "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/6/$x/$y.png" -OutFile $path -MaximumRetryCount 3}
  }
}
foreach($layer in 'lakes','rivers_lake_centerlines'){
  $path="node_modules/terrain6/$layer.geojson"
  if(!(Test-Path $path)){Invoke-WebRequest "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_50m_$layer.geojson" -OutFile $path -MaximumRetryCount 2}
}
