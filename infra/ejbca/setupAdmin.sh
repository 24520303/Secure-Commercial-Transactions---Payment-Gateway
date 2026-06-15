#!/bin/sh

# Generate cert cho SuperAdmin
/opt/keyfactor/bin/ejbca.sh ra setclearpwd superadmin foo123
/opt/keyfactor/bin/ejbca.sh ra setuserstatus superadmin 10
/opt/keyfactor/bin/ejbca.sh batch

echo "Setup thành công!"

# Lệnh này sẽ tạo file /opt/keyfactor/p12/superadmin.p12 trong container. Copy ra thư mục ngoài rồi import vào trình duyệt