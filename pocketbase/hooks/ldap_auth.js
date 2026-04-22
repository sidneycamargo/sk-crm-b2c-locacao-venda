onRecordBeforeAuthWithPasswordRequest((e) => {
  // Custom logic to intercept authentication request.
  // E.g., validation against LDAP server if the user is an LDAP user
  e.next()
}, 'users')
