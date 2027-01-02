# deploy/

The backend is deployed by Argo CD from this repository. Nothing in CI applies
anything to the cluster; a push to `main` is the only thing that changes the
deployment.

## Layout

```
deploy/argocd/root.yaml                   the one Application applied by hand
deploy/argocd/applications/cluster.yaml   wave 0  the namespace
deploy/argocd/applications/backend.yaml   wave 2  the API
deploy/cluster/                           Namespace
deploy/backend/                           Deployment and Service on port 9090
```

Each folder is a kustomization, and the `applications/` folder is one too, so a
file added to it is either listed as a resource or has no effect — it cannot be
silently ignored.

## Bootstrap

Argo CD has to know about one Application; everything else descends from it.

```sh
kubectl apply -f deploy/argocd/root.yaml
```

`altmgo-root` points at `deploy/argocd/applications`, which holds one Application
per service. Sync waves order them: the namespace in wave 0, the workload in
wave 2.

## The repository credential

This repository is private, so Argo cannot read it anonymously. Argo reaches it
over SSH, and the credential is a Secret in the `argocd` namespace, not anything
stored in this repository:

```sh
kubectl -n argocd create secret generic altmgo-repo \
  --from-literal=type=git \
  --from-literal=url=ssh://git@github.com/MiguelRipoll23/altmgo.git \
  --from-file=sshPrivateKey="$HOME/.ssh/id_ed25519" \
  --dry-run=client -o yaml | kubectl apply -f -

kubectl -n argocd label secret altmgo-repo \
  argocd.argoproj.io/secret-type=repository --overwrite
```

Two details decide whether this works: the `argocd.argoproj.io/secret-type=repository`
label, without which Argo does not consider the Secret a credential at all, and a
`url` that matches the `repoURL` of every Application exactly. A Secret with any
other shape sits in the namespace and is ignored, which is how a missing
credential is first seen as `authentication required: Repository not found`.

To rotate the key, replace the Secret the same way; the Applications do not
change.

## How an image reaches the cluster

`.github/workflows/docker-build-push-backend.yaml` builds the `Dockerfile` on
every push to `main` and pushes two tags: `ghcr.io/miguelripoll23/altmgo-backend`
with that commit's SHA, and `:latest` for anything that wants the newest build.
It then writes the SHA tag into `deploy/backend/deployment.yaml` and commits it.
That second commit is what deploys the image: Argo CD compares manifests against
the cluster and never reads the registry, so a rebuilt `:latest` under an
unchanged pod template is a change it cannot see, and the Deployment would keep
running the image it started with until somebody restarted it.

The package is private, so the namespace needs a pull credential for kubelet to
fetch it:

```sh
kubectl -n altmgo create secret docker-registry ghcr-pull \
  --docker-server=ghcr.io \
  --docker-username=<github-user> \
  --docker-password=<token with read:packages>
```

and the Deployment names it in `imagePullSecrets`. Without that, the pod stops at
`ErrImagePull` with `403 Forbidden`.

The Deployment names the SHA tag and runs `imagePullPolicy: IfNotPresent`, so a
new commit's pod pulls that image once and a node keeps the copy it already has.
Rolling back is reverting the commit that named the tag: the previous image is
still in the registry under its own SHA, and Argo syncs the reverted manifest.
The pull credential still has to be in place, because a tag the node has never
seen is fetched the first time a pod asks for it.

A cluster with no registry access can take the image locally instead, which is
the same content the workflow publishes — tagged with the commit the manifest
names, since that is the tag the Deployment asks for:

```sh
commit=sha-$(git rev-parse HEAD)
docker build -t ghcr.io/miguelripoll23/altmgo-backend:"$commit" .
docker save ghcr.io/miguelripoll23/altmgo-backend:"$commit" | sudo k3s ctr -n k8s.io images import -
```

## Settings

The Deployment reads a Secret named `altmgo-secrets`:

* `DATABASE_URL` a standard `postgresql://` URL. The database is the `mgo2`
  namespace's, so the host has to be cluster-qualified: a short name such as
  `mgo2-postgres` only resolves inside the `mgo2` namespace, and the backend
  fails with `getaddrinfo ENOTFOUND mgo2-postgres`.
* `JWT_SECRET` a value of this site's own, e.g. `openssl rand -hex 32`.
* `TURNSTILE_SECRET_KEY` the secret key for the Managed Turnstile registration widget configured
  for `altmgo.vercel.app`. The frontend defaults to the matching public sitekey on that host.
  Registration returns HTTP 503 if a token is supplied and the backend key is missing.
* `MGO2_SERVICE_KEY` the game HTTP API's `WEB_SERVICE_KEY` (in its `mgo2-secrets`).
  The dedicated server settings page calls the game API with it; without it that
  page reports that changes are not accepted. `MGO2_API_URL` overrides the API's
  address, which defaults to `http://mgo2-http.mgo2.svc.cluster.local`.
```sh
kubectl -n altmgo create secret generic altmgo-secrets \
  --from-literal=DATABASE_URL='postgresql://user:password@mgo2-postgres.mgo2.svc.cluster.local:5432/mgo2' \
  --from-literal=JWT_SECRET="$(openssl rand -hex 32)"
```

Add the Turnstile key to the Secret before deploying registration. Restart the backend pods if you
update the key after deployment so the containers read the new environment value.

## Where it is reachable

The Service is a `LoadBalancer` on the node's Tailscale address, port 10000, and
the backend serves HTTPS itself with the same certificate the `mgo2-http`
deployment serves: the Let's Encrypt pair for `altmgo.duckdns.org`, which resolves
to the node's tailnet address. So the API is at
`https://altmgo.duckdns.org:10000`, and only a client on the tailnet can reach it.

The certificate lives in the `mgo2` namespace as the `mgo2-tls` Secret. A
Kubernetes Secret belongs to one namespace, so the Deployment mounts a copy in
the `altmgo` namespace named `altmgo-tls`:

```sh
d=$(mktemp -d)
kubectl -n mgo2 get secret mgo2-tls -o jsonpath='{.data.tls\.crt}' | base64 -d > "$d/tls.crt"
kubectl -n mgo2 get secret mgo2-tls -o jsonpath='{.data.tls\.key}' | base64 -d > "$d/tls.key"
kubectl -n altmgo create secret tls altmgo-tls \
  --cert="$d/tls.crt" --key="$d/tls.key" \
  --dry-run=client -o yaml | kubectl -n altmgo apply -f -
rm -rf "$d"
```

When the certificate is renewed, update both secrets. The Deployment names
`altmgo-tls` under the reloader annotation, so replacing the Secret restarts the
pod to read the new pair.
