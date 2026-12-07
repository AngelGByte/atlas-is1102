param(
  [int[]]$Users = @(150, 200),
  [int]$Runs = 3
)

$ErrorActionPreference = 'Stop'

$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$evidence = Join-Path $repo 'docs\evidencias\09_rendimiento'
$date = Get-Date -Format 'yyyy-MM-dd'
$values = @{}
$envFile = Join-Path $repo '.env'
if (-not (Test-Path $envFile)) {
  throw 'Falta .env local de laboratorio; no se copiará ni publicará.'
}
Get-Content $envFile | ForEach-Object {
  if ($_ -match '^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)$') {
    $values[$matches[1]] = $matches[2].Trim().Trim('"').Trim("'")
  }
}
foreach ($required in @('POSTGRES_PASSWORD', 'ADMIN_EMAIL', 'ADMIN_PASSWORD')) {
  if (-not $values[$required]) {
    throw "Falta la variable local requerida: $required"
  }
}

$k6 = Join-Path $env:LOCALAPPDATA 'Temp\eft-atlas-perf-tools\k6\k6\k6.exe'
$jmeter = Join-Path $env:LOCALAPPDATA 'Temp\eft-atlas-perf-tools\apache-jmeter-5.6.3\bin\jmeter.bat'
$javaHome = 'C:\Program Files\Eclipse Adoptium\jdk-17.0.20.101-hotspot'
if (-not (Test-Path $k6)) { throw "No se encontró k6: $k6" }
if (-not (Test-Path $jmeter)) { throw "No se encontró JMeter: $jmeter" }
if (-not (Test-Path (Join-Path $javaHome 'bin\java.exe'))) { throw "No se encontró Java 17: $javaHome" }
$env:JAVA_HOME = $javaHome
$env:PATH = "$javaHome\bin;$env:PATH"

$dbUrl = "postgres://atlas:$([Uri]::EscapeDataString($values['POSTGRES_PASSWORD']))@db:5432/atlas"
$csv = Join-Path $evidence "09_rendimiento_comparacion_main_vs_branch_$date.csv"
$rows = [System.Collections.Generic.List[object]]::new()
if (Test-Path $csv) {
  Import-Csv -LiteralPath $csv | ForEach-Object { $rows.Add($_) }
}

function Assert-Healthy {
  $ready = $false
  for ($attempt = 0; $attempt -lt 40; $attempt++) {
    docker exec eft07-compare-db pg_isready -U atlas -d atlas *> $null
    if ($LASTEXITCODE -eq 0) { $ready = $true; break }
    Start-Sleep -Seconds 2
  }
  if (-not $ready) { throw 'PostgreSQL no alcanzó estado listo.' }

  $healthy = $false
  for ($attempt = 0; $attempt -lt 40; $attempt++) {
    try {
      $response = Invoke-RestMethod -Uri 'http://127.0.0.1:3340/api/health' -TimeoutSec 3
      if ($response) { $healthy = $true; break }
    } catch {
      Start-Sleep -Seconds 2
    }
  }
  if (-not $healthy) { throw 'Atlas no alcanzó estado saludable.' }
}

function Start-CpuMonitor([string]$path) {
  Start-Job -ArgumentList $path -ScriptBlock {
    param($target)
    while ($true) {
      $stats = docker stats --no-stream --format '{{.CPUPerc}},{{.MemUsage}}' eft07-compare-app 2>$null
      if ($stats) {
        Add-Content -LiteralPath $target -Value "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss'),$stats" -Encoding UTF8
      }
      Start-Sleep -Seconds 5
    }
  }
}

function Convert-ToNumber([string]$value) {
  return [double]::Parse($value, [Globalization.CultureInfo]::InvariantCulture)
}

$variants = @(
  @{ Name = 'main'; Image = 'atlas-eft07-main:local'; Sha = '50d1cf5' },
  @{ Name = 'branch'; Image = 'atlas-eft07-branch:local'; Sha = '35e8ba9' }
)

foreach ($variant in $variants) {
  if (-not (docker image inspect $variant.Image 2>$null)) {
    throw "No se encontró la imagen local $($variant.Image)."
  }
  foreach ($userCount in $Users) {
    foreach ($tool in @('k6', 'jmeter')) {
      for ($run = 1; $run -le $Runs; $run++) {
        $prefix = "09_rendimiento_compare_$($variant.Name)_${tool}_${userCount}_run${run}_$date"
        $txt = Join-Path $evidence "$prefix.txt"
        $cpuFile = Join-Path $evidence "$prefix.cpu.csv"
        $jtl = Join-Path $evidence "$prefix.jtl"
        $log = Join-Path $evidence "$prefix.log"

        $complete = $false
        if ($tool -eq 'k6' -and (Test-Path $txt)) {
          $existingText = Get-Content -LiteralPath $txt -Raw
          $complete = $existingText -match 'Exit: (0|99)' -and
            $existingText -match 'http_req_duration' -and
            $existingText -match 'http_reqs' -and
            $existingText -notmatch 'STATUS: Interrupted'
        } elseif ($tool -eq 'jmeter' -and (Test-Path $txt) -and (Test-Path $jtl)) {
          $existingSamples = @(Import-Csv -LiteralPath $jtl)
          $existingText = Get-Content -LiteralPath $txt -Raw
          $complete = $existingSamples.Count -gt 0 -and
            $existingText -match 'Exit: 0' -and
            $existingText -notmatch 'STATUS: Interrupted'
        }
        if ($complete) {
          Write-Output "Preserved complete run: $($variant.Name) $tool $userCount users run $run/$Runs."
          continue
        }

        $existingApp = docker ps -a --filter 'name=^eft07-compare-app$' --format '{{.Names}}'
        if ($existingApp -eq 'eft07-compare-app') {
          docker rm -f eft07-compare-app | Out-Null
          if ($LASTEXITCODE -ne 0) { throw 'No fue posible reemplazar el contenedor Atlas temporal.' }
        }
        docker run -d --name eft07-compare-app --network eft07-compare-net `
          -p 127.0.0.1:3340:3000 --cpus=2 `
          --env-file $envFile `
          -e NODE_ENV=production -e PORT=3000 -e WEB_CONCURRENCY=2 `
          -e PG_POOL_MAX=10 -e DATABASE_URL=$dbUrl `
          -e DOCUMENT_STORAGE_PATH=/var/lib/atlas/documents $variant.Image | Out-Null
        if ($LASTEXITCODE -ne 0) { throw "No fue posible iniciar la imagen $($variant.Image)." }

        docker restart eft07-compare-db | Out-Null
        if ($LASTEXITCODE -ne 0) { throw 'No fue posible reiniciar PostgreSQL.' }
        docker restart eft07-compare-app | Out-Null
        if ($LASTEXITCODE -ne 0) { throw 'No fue posible reiniciar Atlas.' }
        Assert-Healthy

        $loginBody = @{
          email = $values['ADMIN_EMAIL']
          password = $values['ADMIN_PASSWORD']
        } | ConvertTo-Json
        $auth = Invoke-RestMethod -Uri 'http://127.0.0.1:3340/api/auth/login' `
          -Method Post -ContentType 'application/json' -Body $loginBody
        if (-not $auth.token) { throw 'El login previo a la corrida no devolvió token.' }
        $token = $auth.token

        $runStart = Get-Date
        $loadDescription = if ($tool -eq 'k6') {
          '30s ramp-up, 60s load, 30s ramp-down'
        } else {
          '30s ramp-up, 60s scheduled load'
        }
        $header = @"
Revision: $($variant.Name) ($($variant.Sha))
Dataset: 500 synthetic clients; shared PostgreSQL volume.
Environment: Docker Node 22 + PostgreSQL 16; app CPU limit 2, WEB_CONCURRENCY=2, pool=10. Restarted DB and app before this run.
Tool: $tool; users: $userCount; run $run/$Runs; $loadDescription. One login after restart; token remains in process memory.
Start: $($runStart.ToString('yyyy-MM-dd HH:mm:ss zzz'))
"@
        [IO.File]::WriteAllText($txt, "$header`r`n`r`n", [Text.UTF8Encoding]::new($false))
        [IO.File]::WriteAllText($cpuFile, "timestamp,cpu_memory`r`n", [Text.UTF8Encoding]::new($false))
        $monitor = Start-CpuMonitor $cpuFile

        if ($tool -eq 'k6') {
          $env:BASE_URL = 'http://127.0.0.1:3340'
          $env:ATLAS_PERF_TOKEN = $token
          $env:VUS = [string]$userCount
          $env:RAMP_UP = '30s'
          $env:DURATION = '60s'
          $command = "$k6 run --summary-trend-stats avg,min,med,max,p(90),p(95),p(99) scripts/k6-clients.js"
          $previousErrorActionPreference = $ErrorActionPreference
          $ErrorActionPreference = 'Continue'
          try {
            $k6Output = & $k6 run --quiet --summary-trend-stats 'avg,min,med,max,p(90),p(95),p(99)' `
              (Join-Path $repo 'scripts\k6-clients.js') 2>&1
            $exit = $LASTEXITCODE
          } finally {
            $ErrorActionPreference = $previousErrorActionPreference
          }
          $output = $k6Output | Out-String
          Add-Content -LiteralPath $txt -Value "Command: $command`r`nExit: $exit`r`n$output" -Encoding UTF8
          if ($exit -notin @(0, 99)) {
            Stop-Job $monitor -ErrorAction SilentlyContinue
            Remove-Job $monitor -Force -ErrorAction SilentlyContinue
            throw "k6 finalizó con error inesperado: $exit"
          }
          $percentiles = [regex]::Matches($output, 'http_req_duration[^\r\n]*p\(95\)=([0-9.]+)(ms|s)[^\r\n]*p\(99\)=([0-9.]+)(ms|s)')
          if ($percentiles.Count -eq 0) {
            Stop-Job $monitor -ErrorAction SilentlyContinue
            Remove-Job $monitor -Force -ErrorAction SilentlyContinue
            throw 'No se pudieron leer P95/P99 de k6.'
          }
          $metric = $percentiles[$percentiles.Count - 1]
          $p95 = Convert-ToNumber $metric.Groups[1].Value
          if ($metric.Groups[2].Value -eq 's') { $p95 *= 1000 }
          $p99 = Convert-ToNumber $metric.Groups[3].Value
          if ($metric.Groups[4].Value -eq 's') { $p99 *= 1000 }
          $throughput = [regex]::Match($output, 'http_reqs\.*:\s*([0-9]+)\s+([0-9.]+)/s')
          $failed = [regex]::Match($output, 'http_req_failed[^\r\n]*:\s*([0-9.]+)%\s+([0-9]+)\s+out of\s+([0-9]+)')
          $samples = if ($throughput.Success) { [int]$throughput.Groups[1].Value } else { 0 }
          $rps = if ($throughput.Success) { Convert-ToNumber $throughput.Groups[2].Value } else { 0 }
          $errors = if ($failed.Success) { [int]$failed.Groups[2].Value } else { -1 }
        } else {
          $env:TOKEN = $token
          $command = "JMeter 5.6.3 -n -t jmeter/atlas-load-test.jmx -JUSERS=$userCount -JRAMP_UP=30 -JDURATION=60 -JTHINK_TIME_MS=1000 -JBASE_PORT=3340 -l $jtl -j $log"
          $cmd = "call `"$jmeter`" -n -t `"$(Join-Path $repo 'jmeter\atlas-load-test.jmx')`" -JUSERS=$userCount -JRAMP_UP=30 -JDURATION=60 -JTHINK_TIME_MS=1000 -JBASE_PORT=3340 -l `"$jtl`" -j `"$log`""
          $output = (& $env:ComSpec /d /c $cmd 2>&1 | Out-String)
          $exit = $LASTEXITCODE
          Add-Content -LiteralPath $txt -Value "Command: $command`r`nExit: $exit`r`n$output" -Encoding UTF8
          if ($exit -ne 0 -or -not (Test-Path $jtl) -or (Get-Item $jtl).Length -lt 1000) {
            Stop-Job $monitor -ErrorAction SilentlyContinue
            Remove-Job $monitor -Force -ErrorAction SilentlyContinue
            throw "JMeter falló o no generó muestras válidas: $exit"
          }
          $samplesList = @(Import-Csv -LiteralPath $jtl)
          if ($samplesList.Count -eq 0) {
            Stop-Job $monitor -ErrorAction SilentlyContinue
            Remove-Job $monitor -Force -ErrorAction SilentlyContinue
            throw 'JMeter generó un JTL vacío.'
          }
          $sorted = @($samplesList | ForEach-Object { [double]$_.elapsed } | Sort-Object)
          $p95 = $sorted[[Math]::Ceiling($sorted.Count * 0.95) - 1]
          $p99 = $sorted[[Math]::Ceiling($sorted.Count * 0.99) - 1]
          $errors = @($samplesList | Where-Object { $_.success -ne 'true' -or $_.responseCode -ne '200' }).Count
          $durationSeconds = ([double]$samplesList[-1].timeStamp - [double]$samplesList[0].timeStamp) / 1000
          $rps = [Math]::Round($samplesList.Count / [Math]::Max(1, $durationSeconds), 2)
          $samples = $samplesList.Count
        }

        Stop-Job $monitor -ErrorAction SilentlyContinue
        Receive-Job $monitor -ErrorAction SilentlyContinue | Out-Null
        Remove-Job $monitor -Force -ErrorAction SilentlyContinue
        $cpuSamples = @(Get-Content -LiteralPath $cpuFile | Select-Object -Skip 1 | ForEach-Object {
          $parts = $_.Split(',')
          if ($parts.Count -gt 1 -and $parts[1] -match '^([0-9.]+)%') {
            Convert-ToNumber $Matches[1]
          }
        } | Sort-Object)
        $cpuMedian = if ($cpuSamples.Count) { $cpuSamples[[Math]::Floor($cpuSamples.Count / 2)] } else { -1 }
        $row = [pscustomobject]@{
          revision = $variant.Name
          sha = $variant.Sha
          tool = $tool
          users = $userCount
          run = $run
          p95_ms = [Math]::Round($p95, 2)
          p99_ms = [Math]::Round($p99, 2)
          throughput_req_s = $rps
          samples = $samples
          errors = $errors
          app_cpu_median_pct = $cpuMedian
          cpu_samples = $cpuSamples.Count
          start = $runStart.ToString('yyyy-MM-dd HH:mm:ss zzz')
        }
        $rows.Add($row)
        $rows | Export-Csv -LiteralPath $csv -NoTypeInformation -Encoding UTF8
        Write-Output "$($variant.Name) $tool $userCount users run $run/$Runs`: P95 $([Math]::Round($p95, 2)) ms; P99 $([Math]::Round($p99, 2)) ms; $rps req/s; errors=$errors; app CPU median=$cpuMedian% ($($cpuSamples.Count) samples)."
      }
    }
  }
}

$rows | Format-Table -AutoSize | Out-String | Write-Output
