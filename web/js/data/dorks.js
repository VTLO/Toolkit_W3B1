/* Ported from VTLOgenerat0r (scripts/dork_runner.py seeds + generator pools). */
window.VT_GEN_CATEGORIES = {
    credentials: [
      'site:{target} ext:env', 'site:{target} ext:env "DB_PASSWORD"', 'site:{target} ext:env "API_KEY"',
      'site:{target} "api_key" OR "apikey"', 'site:{target} "secret_key" OR "SECRET_KEY"',
      'site:{target} "password" filetype:log', 'site:{target} "password" filetype:txt',
      'site:{target} ext:yaml "password:"', 'site:{target} ext:json "private_key"',
      'site:{target} inurl:".git/config"', 'site:{target} ext:pem "BEGIN RSA PRIVATE KEY"',
      'site:{target} "aws_secret_access_key"', 'site:{target} "AKIA" intext:AKIA',
      'site:{target} ext:json "type: service_account"'
    ],
    pii: [
      'site:{target} ext:csv intext:"email" intext:"phone"', 'site:{target} ext:xls intext:"ssn"',
      'site:{target} ext:xlsx intext:"date of birth"', 'site:{target} ext:csv "first name" "last name" "email"',
      'site:{target} filetype:csv "password" "username"', 'site:{target} intitle:"index of" "users.csv"',
      'site:{target} intitle:"index of" "customers.csv"', 'site:{target} ext:log intext:"email"',
      'site:{target} filetype:xls "employee" "salary"'
    ],
    admin: [
      'site:{target} inurl:admin', 'site:{target} inurl:/admin/login', 'site:{target} inurl:/phpmyadmin',
      'site:{target} inurl:/jenkins', 'site:{target} inurl:/grafana', 'site:{target} inurl:/kibana',
      'site:{target} inurl:/actuator', 'site:{target} inurl:/swagger-ui', 'site:{target} inurl:/api-docs',
      'site:{target} intitle:"admin panel"', 'site:{target} intitle:"control panel"', 'site:{target} inurl:"/wp-login.php"'
    ],
    errors: [
      'site:{target} "SQL syntax" OR "mysql_fetch"', 'site:{target} "Warning: mysql_"',
      'site:{target} "Fatal error:" filetype:php', 'site:{target} "Stack trace:" filetype:html',
      'site:{target} "Traceback (most recent call last)"', 'site:{target} "NullPointerException"',
      'site:{target} "DEBUG = True" filetype:py', 'site:{target} "APP_DEBUG=true" ext:env',
      'site:{target} inurl:phpinfo.php', 'site:{target} ext:log "error"', 'site:{target} intitle:"index of" "error.log"'
    ],
    cloud: [
      '"{target}" site:s3.amazonaws.com', '"{target}" site:blob.core.windows.net',
      '"{target}" site:storage.googleapis.com', '"{target}" site:firebaseio.com',
      '{target}.s3.amazonaws.com', 'intitle:"index of" site:{target}'
    ],
    subdomains: [
      'site:*.{target}', 'site:*.*.{target}', 'site:*.{target} inurl:login', 'site:*.{target} inurl:admin',
      'site:*.{target} inurl:api', 'site:*.{target} inurl:staging', 'site:*.{target} inurl:dev', 'site:*.{target} inurl:test'
    ],
    params: [
      'site:{target} inurl:url=http', 'site:{target} inurl:redirect=http', 'site:{target} inurl:next=http',
      'site:{target} inurl:?id=', 'site:{target} inurl:?user_id=', 'site:{target} inurl:search=',
      'site:{target} inurl:q=', 'site:{target} inurl:file=', 'site:{target} inurl:path=',
      'site:{target} inurl:include=', 'site:{target} inurl:page=', 'site:{target} inurl:debug='
    ],
    leaks: [
      'site:pastebin.com "{target}"', 'site:pastebin.com "{target}" "password"', 'site:github.com "{target}" "password"',
      'site:github.com "{target}" "api_key"', 'site:github.com "{target}" ".env"', 'site:gist.github.com "{target}"',
      'site:notion.so "{target}"', 'site:docs.google.com "{target}"', 'site:trello.com "{target}"'
    ],
    github: [
      'site:github.com "{target}" "password"', 'site:github.com "{target}" "api_key"', 'site:github.com "{target}" "secret"',
      'site:github.com "{target}" "token"', 'site:github.com "{target}" extension:env',
      'site:github.com "{target}" filename:config.yml', 'site:github.com "{target}" filename:.env',
      'site:github.com "{target}" "BEGIN RSA PRIVATE KEY"'
    ],
    juicy: [
      'site:{target} intitle:"index of" "backup"', 'site:{target} intitle:"index of" "sql"',
      'site:{target} intitle:"index of" "dump"', 'site:{target} ext:sql', 'site:{target} ext:bak',
      'site:{target} ext:old', 'site:{target} inurl:backup', 'site:{target} filetype:pdf "confidential"',
      'site:{target} filetype:pdf "internal use only"'
    ]
  };
window.VT_GEN_GEN_PATTERNS = {
    credentials: ['site:{target} ext:{ext} "{kw}"', 'site:{target} "{kw}" filetype:{ext}', 'site:{target} intext:"{kw}"', 'site:{target} inurl:{kw}'],
    pii: ['site:{target} ext:{ext} intext:"{kw}"', 'site:{target} filetype:{ext} "{kw}"', 'site:{target} intitle:"index of" "{kw}"'],
    admin: ['site:{target} inurl:{kw}', 'site:{target} intitle:"{kw}"', 'site:{target} inurl:/{kw}/login'],
    errors: ['site:{target} "{kw}" filetype:{ext}', 'site:{target} intext:"{kw}"'],
    cloud: ['"{target}" site:{host}', 'site:{target} inurl:{kw}'],
    subdomains: ['site:*.{target} inurl:{kw}', 'site:*.{target} intitle:"{kw}"'],
    params: ['site:{target} inurl:{kw}=', 'site:{target} inurl:"{kw}="'],
    leaks: ['site:{host} "{target}" "{kw}"', 'site:{host} "{target}"'],
    github: ['site:github.com "{target}" "{kw}"', 'site:github.com "{target}" filename:{kw}'],
    juicy: ['site:{target} intitle:"index of" "{kw}"', 'site:{target} ext:{ext}', 'site:{target} inurl:{kw}']
  };
window.VT_GEN_GEN_KW = {
    credentials: ['client_secret', 'access_token', 'bearer', 'jdbc:mysql', 'DB_USER', 'SMTP_PASSWORD', 'REDIS_URL', 'connectionstring', 'private_token', 'id_rsa', 'htpasswd', 'credentials', 'vault_token', 'GITHUB_TOKEN'],
    pii: ['passport', 'national id', 'dob', 'home address', 'credit card', 'iban', 'medical record', 'patient', 'tax id'],
    admin: ['dashboard', 'console', 'manager', 'cpanel', 'webmin', 'portainer', 'rundeck', 'airflow', 'superset', 'adminer'],
    errors: ['undefined index', 'ORA-00933', 'psql: error', 'unhandled exception', 'whoops', 'symfony profiler', 'django.core.exceptions'],
    cloud: ['backup', 'dump', 'export', 'assets', 'uploads'],
    subdomains: ['vpn', 'jira', 'gitlab', 'mail', 'internal', 'uat', 'qa'],
    params: ['return', 'callback', 'dest', 'continue', 'data', 'doc', 'template'],
    leaks: ['password', 'api_key', 'token', 'secret', 'dump', 'leak'],
    github: ['config.json', 'credentials', '.npmrc', 'docker-compose.yml', 'secrets'],
    juicy: ['db', 'archive', 'staging', 'private', 'secret']
  };
window.VT_GEN_GEN_EXT = ['env', 'yml', 'yaml', 'ini', 'conf', 'config', 'json', 'txt', 'log', 'bak', 'sql'];
window.VT_GEN_GEN_HOST = ['s3.amazonaws.com', 'blob.core.windows.net', 'storage.googleapis.com', 'firebaseio.com', 'digitaloceanspaces.com', 'pastebin.com', 'gitlab.com', 'bitbucket.org', 'gist.github.com'];

/* Ported from VTLOsh0d_ (cheat-sheet + jarv.is catalogue). */
window.VT_SHODAN_CATALOG = [
  { name: "Basic Filters", dorks: [
    ["city", "Find devices in a particular city.", 'city:"Bangalore"'],
    ["country", "Find devices in a particular country.", 'country:"IN"'],
    ["geo", "Find devices by geographical coordinates.", 'geo:"56.913055,118.250862"'],
    ["hostname", "Find devices matching the hostname.", 'server: "gws" hostname:"google"'],
    ["net", "Find devices based on an IP address or /x CIDR.", 'net:210.214.0.0/16'],
    ["os", "Find devices based on operating system.", 'os:"windows 7"'],
    ["port", "Find devices based on open ports.", 'proftpd port:21'],
    ["before / after", "Find devices between a given time window.", 'apache after:22/02/2009 before:14/3/2010'],
  ]},
  { name: "Exposed Services & Devices", dorks: [
    ["Citrix", "Find Citrix Gateway.", 'title:"citrix gateway"'],
    ["Wifi Passwords", "Cleartext wifi passwords surfaced in Shodan.", 'html:"def_wirelesspassword"'],
    ["Surveillance Cams", "Surveillance cameras (uc-httpd).", 'NETSurveillance uc-httpd'],
    ["Fuel Pumps", "Fuel pumps with a CLI terminal exposed.", '"privileged command" GET'],
    ["Windows RDP", "Windows RDP handshake banner.", '"\\x03\\x00\\x00\\x0b\\x06\\xd0\\x00\\x00\\x124\\x00"'],
    ["MongoDB", "MongoDB servers exposing server information.", '"MongoDB Server Information" port:27017 -authentication'],
    ["FTP Anonymous (banner)", "FTP servers allowing anonymous access.", '"220" "230 Login successful." port:21'],
    ["Jenkins", "Unrestricted Jenkins dashboards.", 'x-jenkins 200'],
    ["Hacked Routers", "Routers that got compromised.", 'hacked-router-help-sos'],
    ["Open ATM", "ATM availability (NCR, SNMP).", 'NCR Port:"161"'],
    ["Telnet Access", "Telnet gateways with no password.", 'port:23 console gateway'],
    ["Misconfigured WordPress", "Exposed wp-config.php creation script.", 'http.html:"* The wp-config.php creation script uses this file"'],
    ["Hiring", "Sites advertising recruiting headers.", '"X-Recruiting:"'],
    ["Android Debug Bridge", "Android root bridges on port 5555.", '"Android Debug Bridge" "Device" port:5555'],
    ["Ethereum Miners", "Miners running ETH.", '"ETH - Total speed"'],
    ["Tesla PowerPack", "Charging status of Tesla PowerPacks.", 'http.title:"Tesla PowerPack System" http.component:"d3" -ga3ca4f2'],
    ["Default Password", "Devices advertising a default password.", '"default password"'],
    ["Windows RDP + Screenshots", "Windows servers with RDP and screenshots.", 'os:windows port:3389 has_screenshot:yes'],
    ["MySQL in London", "MySQL servers in London, GB.", 'country:gb city:london product:MySQL'],
    ["Google Expired SSL", "Google-owned hosts with expired SSL certs.", 'org:google ssl.cert.expired:true'],
    ["Unprotected VNC", "VNC with authentication disabled.", '"authentication disabled" "RFB 003.008"'],
    ["FTP Anonymous Login", "FTP anonymous login OK.", 'anonymous@ login ok. port:"21"'],
    ["SMB No Authentication", "SMB with authentication disabled.", 'port:"445" Authentication: "disabled"'],
    ["SMB No Auth — DC", "Domain controllers with SMB auth disabled.", '"Authentication: disabled" NETLOGON SYSVOL -unix port:445'],
    ["Cisco No Authentication", "Cisco devices advertising the cisco/cisco notice.", '"This feature requires the one-time use of the username \\"cisco\\" with the password \\"cisco\\""'],
    ["HP Printers", "HP printers via embedded HTTP server.", '"Serial Number:" "Built:" "Server: HP HTTP"'],
    ["Xerox/Epson Printers (Linux UPnP)", "Epson Linux UPnP print servers.", '"SERVER: EPSON_Linux UPnP" "200 OK"'],
    ["Xerox/Epson Printers (HTTP)", "Epson HTTP print servers.", '"Server: EPSON-HTTP" "200 OK"'],
  ]},
  { name: "Device Types", dorks: [
    ["Firewall","device:firewall","device:firewall"],["Router","device:router","device:router"],
    ["WAP","device:wap","device:wap"],["Webcam","device:webcam","device:webcam"],
    ["Media","device:media","device:media"],["Broadband Router",'device:"broadband router"','device:"broadband router"'],
    ["PBX","device:pbx","device:pbx"],["Printer","device:printer","device:printer"],
    ["Switch","device:switch","device:switch"],["Storage","device:storage","device:storage"],
    ["Specialized","device:specialized","device:specialized"],["Phone","device:phone","device:phone"],
    ["VoIP",'device:"voip"','device:"voip"'],["VoIP Phone",'device:"voip phone"','device:"voip phone"'],
    ["VoIP Adaptor",'device:"voip adaptor"','device:"voip adaptor"'],["Load Balancer",'device:"load balancer"','device:"load balancer"'],
    ["Print Server",'device:"print server"','device:"print server"'],["Terminal","device:terminal","device:terminal"],
    ["Remote","device:remote","device:remote"],["Telecom","device:telecom","device:telecom"],
    ["Power","device:power","device:power"],["Proxy","device:proxy","device:proxy"],
    ["PDA","device:pda","device:pda"],["Bridge","device:bridge","device:bridge"],
  ]},
  { name: "Industrial Control Systems", dorks: [
    ["Samsung Billboards", "Samsung electronic billboards.", '"Samsung" "LED" billboard'],
    ["Gas Pumps", "Gas station pump controllers.", '"fuel pump" port:23 OR port:502'],
    ["License Plate Readers", "Automatic license plate readers.", 'ALPR camera'],
    ["Traffic Lights", "Traffic light and red light camera systems.", 'traffic light controller'],
    ["Voting Machines", "Voting machines in the United States.", 'voting machine'],
    ["Cisco Wiretap", "Cisco lawful intercept wiretaps.", 'Cisco intercept'],
    ["Prison Pay Phones", "Prison facility pay phones.", 'prison call management'],
    ["Tesla PowerPack", "Tesla PowerPack battery charging status.", 'tesla powerpack'],
    ["EV Chargers", "Electric vehicle charging stations.", '"charging station" OR "ev charger"'],
    ["Maritime Satellites", "Maritime satellite communication systems.", 'maritime satellite'],
    ["Submarine Control", "Submarine mission control dashboards.", 'submarine sonar'],
    ["CAREL Refrigeration", "CAREL PlantVisor refrigeration units.", 'CAREL plantvisor'],
    ["Nordex Turbines", "Nordex wind turbine farm systems.", 'Nordex windmill'],
    ["C4 Vehicle Trackers", "C4 Max commercial vehicle GPS trackers.", 'C4 Max GPS'],
    ["DICOM X-Ray", "DICOM medical X-ray machine systems.", 'DICOM xray'],
    ["GaugeTech Meters", "GaugeTech electricity meter systems.", 'GaugeTech meter'],
    ["Siemens Industrial", "Siemens industrial automation systems.", 'Siemens automation'],
    ["Siemens HVAC", "Siemens HVAC building control systems.", 'Siemens HVAC'],
    ["Door/Lock Control", "Door and lock access control systems.", 'access control door'],
    ["Railroad Mgmt", "Railroad management and signaling systems.", 'railroad signal'],
  ]},
  { name: "Remote Desktop", dorks: [
    ["Unprotected VNC", "VNC with authentication disabled.", '"authentication disabled" "RFB 003"'],
    ["Windows RDP", "Windows RDP accessible systems.", 'port:3389 os:windows'],
  ]},
  { name: "Network Infrastructure", dorks: [
    ["Weave Scope", "Weave container management dashboards.", 'weave scope'],
    ["MongoDB Exposed", "MongoDB instances without authentication.", 'mongodb -authentication'],
    ["Mongo Express", "Mongo Express web interface exposed.", 'mongo-express'],
    ["Jenkins Exposed", "Unrestricted Jenkins CI dashboards.", 'jenkins'],
    ["Docker API", "Docker API endpoints exposed.", 'Docker API port:2375'],
    ["Docker Registry", "Docker private registry access.", 'docker registry'],
    ["Pi-hole DNS", "Pi-hole open DNS servers.", 'pi-hole'],
    ["Telnet Root", "Already logged in as root via Telnet.", 'port:23 login'],
    ["Android Bridges", "Android root bridges on port 5555.", '"Android Debug Bridge" port:5555'],
    ["Lantronix Adapter", "Lantronix serial-to-ethernet leaking passwords.", 'lantronix'],
    ["Citrix Gateway", "Citrix virtual apps and desktops.", 'citrix gateway'],
    ["Cisco Smart Install", "Cisco Smart Install protocol exposed.", 'cisco smart install'],
    ["PBX Gateways", "IP PBX phone gateway systems.", 'pbx gateway'],
    ["Polycom Video", "Polycom video conferencing systems.", 'polycom'],
    ["Bomgar Help Desk", "Bomgar remote support portal access.", 'bomgar'],
    ["Intel AMT CVE-2017-5689", "Intel Active Management vulnerable.", 'Intel-AMT'],
    ["HP iLO 4 CVE-2017-12542", "HP iLO 4 vulnerable systems.", 'hp ilo 4'],
    ["Exchange OWA", "Outlook Web Access exposed.", 'outlook web access'],
    ["Lync/Skype", "Skype for Business/Lync servers.", 'skype for business'],
  ]},
  { name: "Network Attached Storage", dorks: [
    ["SMB Shares", "SMB file shares with open access.", 'port:445 smb'],
    ["Anonymous FTP", "FTP servers with anonymous login.", '"220" "230 Login successful" port:21'],
    ["Iomega/LenovoEMC NAS", "Iomega and LenovoEMC NAS devices.", 'iomega nas'],
    ["Buffalo TeraStation", "Buffalo TeraStation NAS systems.", 'buffalo terastation'],
    ["Logitech Media", "Logitech media server instances.", 'logitech media'],
    ["Plex Media Server", "Plex media server instances.", 'plex media server'],
    ["Tautulli/PlexPy", "Tautulli Plex monitoring dashboards.", 'tautulli'],
  ]},
  { name: "Webcams & Video", dorks: [
    ["Yawcam", "Yawcam live stream webcams.", 'yawcam'],
    ["WebcamXP/7", "WebcamXP and webcam7 systems.", 'webcamxp'],
    ["Android IP Webcam", "Android IP camera server.", '"Android IP Webcam"'],
    ["Security DVR", "Security DVR recording systems.", 'dvr security'],
  ]},
  { name: "Printers & Copiers", dorks: [
    ["HP Printers", "HP network printers.", '"server: hp http" port:80'],
    ["Xerox Copiers", "Xerox network copiers and multifunction devices.", 'xerox'],
    ["Epson Printers", "Epson network printers.", '"server: epson" port:80'],
    ["Canon Printers", "Canon network printers and multifunction devices.", 'canon printer'],
  ]},
  { name: "Home & Smart Devices", dorks: [
    ["Yamaha Stereos", "Yamaha networked stereo systems.", 'yamaha'],
    ["AirPlay Receivers", "Apple AirPlay audio receivers.", 'airplay'],
    ["Chromecast/Smart TV", "Chromecast and smart TV devices.", 'chromecast OR "smart tv"'],
    ["Crestron Home", "Crestron smart home control systems.", 'crestron'],
  ]},
  { name: "Miscellaneous", dorks: [
    ["OctoPrint 3D", "OctoPrint 3D printer control panels.", 'octoprint'],
    ["Ethereum Miners", "Ethereum mining pool connections.", '"ETH" miner'],
    ["Apache Directory", "Apache servers with directory listing.", '"Index of /" apache'],
    ["Misconfigured WP", "WordPress with exposed configuration.", 'wp-config.php'],
    ["Minecraft Servers", "Minecraft multiplayer servers.", 'minecraft server'],
    ["North Korea", "Everything indexed in North Korea.", 'country:kp'],
    ["Quote of Day", "TCP Quote of the Day service.", 'port:17 "Quote of the Day"'],
  ]},
];
window.VT_SHODAN_DEVICES = ["","firewall","router","wap","webcam","media","broadband router","pbx","printer","switch","storage","specialized","phone","voip","voip phone","voip adaptor","load balancer","print server","terminal","remote","telecom","power","proxy","pda","bridge"];

/* Ported from VTLOsint (dork generator templates + pip map). */
window.VT_OSINT_TEMPLATES = [
    ["Dork · Texte sur un site", 'intext:"{T}" site:example.com'],
    ["Dork · Documents sur un site", "site:{T} ext:doc | ext:docx | ext:odt | ext:rtf | ext:sxw | ext:psw | ext:ppt | ext:pptx | ext:pps | ext:csv"],
    ["Dork · Répertoire ouvert (index of)", 'intitle:"index of" "{T}"'],
    ["Dork · Tous les mots dans le titre", "allintitle: {T}"],
    ["Dork · Tous les mots dans l'URL", "allinurl: {T}"],
    ["Dork · Pages qui pointent vers", "link:{T}"],
    ["Dork · Définir un terme", "define:{T}"],
    ["Facebook · Recherche de groupes", 'site:facebook.com inurl:group "{T}"'],
    ["Facebook · Publications de groupe", 'site:facebook.com inurl:wall "{T}"'],
    ["Facebook · Pages", 'site:facebook.com inurl:pages "{T}"'],
    ["Facebook · Profils publics", 'allinurl: people "{T}" site:facebook.com'],
    ["Facebook · Par ID", "id {T} site:facebook.com *"],
    ...["photos-by", "photos-liked", "photos-of", "photos-commented", "friends", "videos", "videos-by", "videos-liked",
      "videos-commented", "events-joined", "relatives"].map((p) => ["FQL · " + p + " (ID)", "https://www.facebook.com/search/{T}/" + p]),
    ["LinkedIn · Profils publics", 'site:linkedin.com inurl:pub "{T}"'],
    ["LinkedIn · Profils mis à jour", 'site:linkedin.com inurl:updates "{T}"'],
    ["LinkedIn · Pages d'entreprise", 'site:linkedin.com inurl:companies "{T}"'],
    ["MySpace · Profils", 'site:myspace.com inurl:profile "{T}"'],
    ["MySpace · Blogs", 'site:myspace.com inurl:blogs "{T}"'],
    ["MySpace · Vidéos", 'site:myspace.com "{T}" "videos"'],
    ["Telegram · Canaux et utilisateurs", 'site:t.me "{T}"'],
    ["Pastebin · Mentions", 'site:pastebin.com "{T}"'],
  ]
window.VT_PIP = {
    "sherlock-project/sherlock": ["sherlock-project", "sherlock --help"],
    "soxoj/maigret": ["maigret", "maigret --help"],
    "mxrch/ghunt": ["ghunt", "ghunt --help"],
    "megadose/toutatis": ["toutatis", "toutatis -h"],
  }
