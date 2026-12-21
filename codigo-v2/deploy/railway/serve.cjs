const express = require('express')
const helmet = require('helmet')
const path = require('node:path')
const api = require('./dist/app').default

const app = express()
const web = path.join(__dirname, 'web')
app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: false }))
// No strip /api or /uploads: the backend still enforces the original routes and access rules.
app.use((req, res, next) => {
  if (/^\/(?:api|uploads)(?:\/|$)/i.test(req.path)) return api(req, res, next)
  return next()
})
app.use(express.static(web, { dotfiles: 'deny', index: 'index.html' }))
app.get('*', (req, res) => {
  if (path.extname(req.path) || !req.accepts('html')) return res.sendStatus(404)
  return res.sendFile(path.join(web, 'index.html'))
})
app.listen(Number(process.env.PORT || 8080), '0.0.0.0')
