#!/bin/sh
# Read-only host probe for the portable Tessera desktop deployment on Linux (SberOS and relatives).
# Run it as the ordinary user that will run the app, from a directory where you may create files.
# It uses no elevated rights and touches nothing except its own report file and one throwaway
# executable used to test whether files under the user's home directory are allowed to run.
out="tessera-host-probe-$(date +%Y%m%d-%H%M%S).txt"
{
  echo "== os =="
  cat /etc/os-release 2>/dev/null || echo "os-release: absent"
  uname -srm
  echo
  echo "== unprivileged user namespaces (this decides whether Electron can start at all) =="
  echo -n "kernel.unprivileged_userns_clone = "; cat /proc/sys/kernel/unprivileged_userns_clone 2>/dev/null || echo "knob absent"
  echo -n "user.max_user_namespaces        = "; cat /proc/sys/user/max_user_namespaces 2>/dev/null || echo "knob absent"
  echo -n "apparmor_restrict_unprivileged_userns = "; cat /proc/sys/kernel/apparmor_restrict_unprivileged_userns 2>/dev/null || echo "knob absent"
  echo
  echo "== user namespaces actually usable by this process =="
  if unshare -Ur true 2>/dev/null; then echo "unshare -Ur: OK"; else echo "unshare -Ur: BLOCKED"; fi
  echo
  echo "== glibc =="
  ldd --version 2>/dev/null | head -n 1 || echo "ldd: absent"
  getconf GNU_LIBC_VERSION 2>/dev/null
  echo
  echo "== runtime libraries Electron needs (presence in the loader cache) =="
  for lib in libnss3.so libnssutil3.so libgtk-3.so.0 libgbm.so.1 libasound.so.2 libdrm.so.2 libxkbcommon.so.0 libatk-1.0.so.0 libcups.so.2; do
    if ldconfig -p 2>/dev/null | grep -q "$lib"; then echo "OK   $lib"; else echo "MISS $lib"; fi
  done
  echo
  echo "== desktop session =="
  echo "XDG_SESSION_TYPE=${XDG_SESSION_TYPE:-unset} DISPLAY=${DISPLAY:-unset} WAYLAND_DISPLAY=${WAYLAND_DISPLAY:-unset}"
  echo
  echo "== is execution allowed from this (non-system) location =="
  probe="./tessera-probe-exec.$$"
  printf '#!/bin/sh\necho EXEC_OK\n' > "$probe" 2>/dev/null && chmod +x "$probe" 2>/dev/null
  if [ -f "$probe" ]; then
    "./$probe" 2>&1 || echo "EXEC_BLOCKED"
    rm -f "$probe"
  else
    echo "WRITE_BLOCKED_IN_CWD"
  fi
  echo
  echo "== mounts with noexec affecting the home directory =="
  mount 2>/dev/null | grep -E "on ($HOME|/) " || mount 2>/dev/null | head -n 5
  echo
  echo "== identity and space =="
  id
  df -h "$PWD" 2>/dev/null | tail -n 1
} > "$out" 2>&1
cat "$out"
echo "report written: $out"
