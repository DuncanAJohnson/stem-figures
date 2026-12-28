// Big-O growth graphs: two ready-made graphs on Math's Coordinate Grid, which
// needs no changes to draw them, so the directory links to them instead of
// having a generator here. The pictures in static/big-o/ are what each link
// opens on.

import { SITES } from '$shared/catalog/index'

export const BIG_O = [
  {
    title: 'Big-O growth graph',
    text: 'O(1), O(log n), O(n), O(n log n), O(n²) and O(2ⁿ), lettered A to F in that order.',
    image: '/big-o/big-o-growth-graph.png',
    alt: 'Six curves of steps against input size, lettered A to F from the slowest growing to the fastest',
    href: `${SITES.math.url}/coordinate-grid?xFrom=0&xTo=10&yFrom=0&yTo=40&yStep=4&xEvery=0&yEvery=0&xLabelMode=none&yLabelMode=none&xTitle=Input+size%2C+n&xTitleMode=text&yTitle=Steps&yTitleMode=text&gridlines=light&xStartCap=none&yStartCap=none&eq=y%3D1%2C+x+%3E%3D+0%7Carrows%3Dnone%7Cends%3Dhidden%7Ccolor%3Dorange&eq=y%3Dlog_2%28x%29%2C+x+%3E%3D+0%7Carrows%3Dnone%7Cends%3Dhidden%7Ccolor%3Dgreen&eq=y%3Dx%2C+x+%3E%3D+0%7Carrows%3Dnone%7Cends%3Dhidden%7Ccolor%3Dblue&eq=y%3Dx*log_2%28x%29%2C+x+%3E%3D+0%7Carrows%3Dnone%7Cends%3Dhidden%7Ccolor%3Dpurple&eq=y%3Dx%5E2%2C+x+%3E%3D+0%7Carrows%3Dnone%7Cends%3Dhidden%7Ccolor%3Dred&eq=y%3D2%5Ex%2C+x+%3E%3D+0%7Carrows%3Dnone%7Cends%3Dhidden&eq=A%289.6%2C1%29%2C+B%287%2C2.807%29%2C+C%288.5%2C8.5%29%2C+D%288.5%2C26.24%29%2C+E%286%2C36%29%2C+F%285%2C32%29`,
  },
  {
    title: 'Match the Big-O curves',
    text: 'Four black curves lettered A to D: O(log n), O(n), O(n²) and O(2ⁿ).',
    image: '/big-o/match-the-big-o-curves.png',
    alt: 'Four unlabeled curves of steps against input size, lettered A to D',
    href: `${SITES.math.url}/coordinate-grid?xFrom=0&xTo=10&yFrom=0&yTo=40&yStep=4&xEvery=0&yEvery=0&xLabelMode=none&yLabelMode=none&xTitle=Input+size%2C+n&xTitleMode=text&yTitle=Steps&yTitleMode=text&gridlines=light&xStartCap=none&yStartCap=none&eq=y%3Dlog_2%28x%29%2C+x+%3E%3D+0%7Carrows%3Dnone%7Cends%3Dhidden&eq=y%3Dx%2C+x+%3E%3D+0%7Carrows%3Dnone%7Cends%3Dhidden&eq=y%3Dx%5E2%2C+x+%3E%3D+0%7Carrows%3Dnone%7Cends%3Dhidden&eq=y%3D2%5Ex%2C+x+%3E%3D+0%7Carrows%3Dnone%7Cends%3Dhidden&eq=A%288%2C3%29%2C+B%288%2C8%29%2C+C%286%2C36%29%2C+D%285%2C32%29`,
  },
]
