@echo off
set MSBUILDPATH=C:\Program Files (x86)\Microsoft Visual Studio\18\BuildTools\MSBuild\Current\Bin
set PATH=%MSBUILDPATH%;%PATH%
MSBuild.exe server\node_modules\better-sqlite3\build\better_sqlite3.vcxproj /p:Configuration=Release;Platform=x64 /clp:Verbosity=minimal /nologo
