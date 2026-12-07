#!/bin/sh
# Nightly: dump the database as SQL text, encrypted, into the private repo Acs176/nibelung-backup (as
# spanish-buddy.sql.age, next to Nibelung's dump; same deploy key, in the spanishbuddy user's ~/.ssh) and push it, if
# anything changed.
# Restore on a new VM: run deploy.sh, then decrypt with the key on Adrián's Mac (~/.config/age/vm-backups.key):
#   git clone git@github.com:Acs176/nibelung-backup.git /tmp/b && age -d -i ~/.config/age/vm-backups.key /tmp/b/spanish-buddy.sql.age > spanish-buddy.sql
#   then on the VM: sudo systemctl stop spanish-buddy && sudo rm -f /srv/spanish-buddy/data/spanish-buddy.db* \
#   && sudo -u spanishbuddy sqlite3 /srv/spanish-buddy/data/spanish-buddy.db < spanish-buddy.sql && sudo systemctl start spanish-buddy
set -e
DB=/srv/spanish-buddy/data/spanish-buddy.db
REPO=/srv/spanish-buddy/backup-repo
export GIT_SSH_COMMAND="ssh -i $HOME/.ssh/nibelung_backup -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new"
[ -d $REPO/.git ] || git clone -q git@github.com:Acs176/nibelung-backup.git $REPO
cd $REPO
git pull -q --ff-only
sqlite3 $DB ".backup /tmp/spanish-buddy-backup.db"   # a consistent copy, even while the API is writing
sqlite3 /tmp/spanish-buddy-backup.db .dump > /tmp/spanish-buddy.sql
rm /tmp/spanish-buddy-backup.db
# encrypted for the key on Adrián's Mac: GitHub only ever sees ciphertext.
# age output differs every run, so "changed?" is decided on the plain dump's hash, kept outside the repo
SUM=$(sha256sum /tmp/spanish-buddy.sql | cut -d" " -f1)
[ "$SUM" = "$(cat $HOME/.spanish-buddy-backup.sha 2>/dev/null)" ] && [ -f spanish-buddy.sql.age ] && { rm /tmp/spanish-buddy.sql; echo "backup: no changes"; exit 0; }
age -r age1ahp4dls2c9ptxpesykgvcyp3c9scx5vcu5qj4mvm6lgfl2nspazst4n7td -o spanish-buddy.sql.age /tmp/spanish-buddy.sql
rm /tmp/spanish-buddy.sql
git rm -q --ignore-unmatch spanish-buddy.sql   # the old plain dump
git add spanish-buddy.sql.age
git -c user.name="Spanish Buddy server" -c user.email="spanish-buddy@localhost" commit -q -m "Spanish Buddy backup $(date -u +%F)"
git push -q
echo $SUM > $HOME/.spanish-buddy-backup.sha
echo "backup: pushed"
