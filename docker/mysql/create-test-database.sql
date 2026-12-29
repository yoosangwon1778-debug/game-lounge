-- 자동 테스트가 쓰는 DB. MySQL 컨테이너를 처음 만들 때 한 번만 실행돼요
CREATE DATABASE gamelounge_test;
GRANT ALL ON gamelounge_test.* TO 'gamelounge'@'%';
