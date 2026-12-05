import type { MetadataRoute } from 'next'
import { buildRobotsConfig } from './lib/crawlerPolicy'
import { SITE } from './lib/profileFormat'

export default function robots(): MetadataRoute.Robots {
  return buildRobotsConfig(SITE)
}
