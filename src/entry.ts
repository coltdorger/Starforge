if (new URLSearchParams(location.search).get('map') === 'provinces') {
  document.body.textContent = 'Loading Earth…'
  import('./render/provinces').then(module => module.start()).catch(error => {
    document.body.textContent = 'Province map unavailable. ' + error
    const back = document.createElement('a')
    back.href = './'
    back.textContent = ' Return to Starforge'
    document.body.append(back)
  })
} else {
  void import('./main')
}
