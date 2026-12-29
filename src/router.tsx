import { createRouter } from '@tanstack/react-router'
import { routeTree } from './routeTree.gen'

export function getRouter() {
  // Robots rules match paths case-sensitively, so private prefixes must too.
  return createRouter({ routeTree, caseSensitive: true })
}
