export const getLenkerVolume = (title?: string) => {
  const cleanTitle = (title ?? '').trim()
  let postil = cleanTitle.split(' ')[0] ?? ''
  if (postil === 'Trinity') {
    postil += ' ' + (cleanTitle.split(' ')[1] ?? '')
  }

  switch (postil) {
    case 'Advent':
      return '- Epistles (vol 7) & \n- Gospels (vol 10)'
    case 'Christmas':
      return '- Epistles (vol 7 & 8) & \n- Gospels (vol 10 & 11)'
    case 'Lent':
      return '- Epistles (vol 8) & \n- Gospels (vol 11)'
    case 'Easter':
      return '- Epistles (vol 8 & 9) & \n- Gospels (vol 11 & 12)'
    case 'Trinity I':
      return '- Epistles (vol 9) & \n- Gospels (vol 13)'
    case 'Trinity II':
      return '- Epistles (vol 9) & \n- Gospels (vol 14)'
    default:
      return '- Error in Title -> Unknown volume of Lenker\'s work!'
  }
}
