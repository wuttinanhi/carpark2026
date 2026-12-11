
# class TestUserService:
#     """Test cases for UserService functionality"""

#     def test_register_user_success(self):
#         """Test successful user registration"""
#         print("Testing user registration...")

#         # Test data
#         email = "test@example.com"
#         password = "testpassword123"
#         username = "testuser"
#         firstname = "Test"
#         lastname = "User"
#         phone_number = "0812345678"
#         citizen_id = "1234567890123"

#         # Register user
#         user = UserService.register(
#             email=email,
#             password=password,
#             username=username,
#             firstname=firstname,
#             lastname=lastname,
#             phone_number=phone_number,
#             citizen_id=citizen_id,
#         )

#         # Assertions
#         assert user is not None
#         assert user.id is not None
#         assert user.email == email
#         assert user.username == username
#         assert user.firstname == firstname
#         assert user.lastname == lastname
#         assert user.phone_number == phone_number
#         assert user.citizen_id == citizen_id

#         # Verify password was hashed
#         assert user.password != password
#         assert len(user.password) > 20  # bcrypt hash is long

#         print("User registration test passed")

#     def test_register_user_duplicate_email(self):
#         """Test registration with duplicate email fails"""
#         print("Testing duplicate email registration...")

#         # Register first user
#         UserService.register(
#             email="duplicate@example.com",
#             password="password123",
#             username="user1",
#             firstname="User",
#             lastname="One",
#             phone_number="0812345678",
#             citizen_id="1234567890123",
#         )

#         # Try to register second user with same email
#         with pytest.raises(Conflict):
#             UserService.register(
#                 email="duplicate@example.com",
#                 password="password456",
#                 username="user2",
#                 firstname="User",
#                 lastname="Two",
#                 phone_number="0876543210",
#                 citizen_id="9876543210987",
#             )

#         print("Duplicate email test passed")

#     def test_register_user_duplicate_username(self):
#         """Test registration with duplicate username fails"""
#         print("Testing duplicate username registration...")

#         # Register first user
#         UserService.register(
#             email="user1@example.com",
#             password="password123",
#             username="duplicate_username",
#             firstname="User",
#             lastname="One",
#             phone_number="0812345678",
#             citizen_id="1234567890123",
#         )

#         # Try to register second user with same username
#         with pytest.raises(Conflict):
#             UserService.register(
#                 email="user2@example.com",
#                 password="password456",
#                 username="duplicate_username",
#                 firstname="User",
#                 lastname="Two",
#                 phone_number="0876543210",
#                 citizen_id="9876543210987",
#             )

#         print("Duplicate username test passed")

#     def test_login_success(self):
#         """Test successful login"""
#         print("Testing successful login...")

#         # Register user
#         user = UserService.register(
#             email="login@example.com",
#             password="loginpassword123",
#             username="loginuser",
#             firstname="Login",
#             lastname="User",
#             phone_number="0812345678",
#             citizen_id="1234567890123",
#         )

#         # Test login
#         login_result = UserService.login("login@example.com", "loginpassword123")
#         assert login_result is True

#         print("Login success test passed")

#     def test_login_wrong_password(self):
#         """Test login with wrong password fails"""
#         print("Testing login with wrong password...")

#         # Register user
#         UserService.register(
#             email="wrongpass@example.com",
#             password="correctpassword123",
#             username="wrongpassuser",
#             firstname="Wrong",
#             lastname="Password",
#             phone_number="0812345678",
#             citizen_id="1234567890123",
#         )

#         # Test login with wrong password
#         login_result = UserService.login("wrongpass@example.com", "wrongpassword123")
#         assert login_result is False

#         print("Wrong password test passed")

#     def test_login_nonexistent_user(self):
#         """Test login with nonexistent user fails"""
#         print("Testing login with nonexistent user...")

#         # Test login with non-existent email
#         login_result = UserService.login("nonexistent@example.com", "anypassword")
#         assert login_result is False

#         print("Nonexistent user login test passed")

#     def test_find_by_email_success(self):
#         """Test finding user by email"""
#         print("Testing find by email...")

#         # Register user
#         expected_user = UserService.register(
#             email="find@example.com",
#             password="findpassword123",
#             username="finduser",
#             firstname="Find",
#             lastname="User",
#             phone_number="0812345678",
#             citizen_id="1234567890123",
#         )

#         # Find user by email
#         found_user: User = UserService.find_by_email("find@example.com")

#         # Assertions
#         assert found_user is not None
#         assert found_user.id == expected_user.id
#         assert found_user.email == expected_user.email
#         assert found_user.username == expected_user.username

#         print("Find by email test passed")

#     def test_find_by_email_not_found(self):
#         """Test finding user by email when user doesn't exist"""
#         print("Testing find by email - not found...")

#         # Try to find non-existent user
#         found_user: User = UserService.find_by_email("nonexistent@example.com")
#         assert found_user is None

#         print("Find by email - not found test passed")

#     def test_find_by_id_success(self):
#         """Test finding user by ID"""
#         print("Testing find by ID...")

#         # Register user
#         expected_user = UserService.register(
#             email="findid@example.com",
#             password="findidpassword123",
#             username="findiduser",
#             firstname="Find",
#             lastname="ID",
#             phone_number="0812345678",
#             citizen_id="1234567890123",
#         )

#         # Find user by ID
#         found_user: User = UserService.find_by_id(expected_user.id)

#         # Assertions
#         assert found_user is not None
#         assert found_user.id == expected_user.id
#         assert found_user.email == expected_user.email
#         assert found_user.username == expected_user.username

#         print("Find by ID test passed")

#     def test_find_by_id_not_found(self):
#         """Test finding user by ID when user doesn't exist"""
#         print("Testing find by ID - not found...")

#         # Try to find non-existent user
#         found_user: User = UserService.find_by_id(99999)
#         assert found_user is None

#         print("Find by ID - not found test passed")

#     def test_update_user_success(self):
#         """Test updating user information"""
#         print("Testing user update...")

#         # Register user
#         user = UserService.register(
#             email="update@example.com",
#             password="updatepassword123",
#             username="updateuser",
#             firstname="Update",
#             lastname="User",
#             phone_number="0812345678",
#             citizen_id="1234567890123",
#         )

#         # Update user information
#         user.firstname = "Updated"
#         user.lastname = "Name"
#         user.phone_number = "0876543210"
#         user.citizen_id = "9876543210987"

#         updated_user = UserService.update(user)

#         # Assertions
#         assert updated_user.firstname == "Updated"
#         assert updated_user.lastname == "Name"
#         assert updated_user.phone_number == "0876543210"
#         assert updated_user.citizen_id == "9876543210987"

#         # Verify in database
#         db_user: User = UserService.find_by_id(user.id)
#         assert db_user.firstname == "Updated"
#         assert db_user.lastname == "Name"

#         print("User update test passed")

#     def test_change_password_success(self):
#         """Test changing user password"""
#         print("Testing password change...")

#         old_password = "oldpassword123"
#         new_password = "newpassword456"

#         # Register user
#         user = UserService.register(
#             email="changepass@example.com",
#             password=old_password,
#             username="changepassuser",
#             firstname="Change",
#             lastname="Password",
#             phone_number="0812345678",
#             citizen_id="1234567890123",
#         )

#         old_password_hash = user.password

#         # Change password
#         UserService.change_password(user, new_password)

#         # Verify password was changed
#         assert user.password != old_password_hash

#         # Verify new password works
#         login_result = UserService.login("changepass@example.com", new_password)
#         assert login_result is True

#         # Verify old password doesn't work
#         old_login_result = UserService.login("changepass@example.com", old_password)
#         assert old_login_result is False

#         print("Password change test passed")

#     def test_paginate_user_basic(self):
#         """Test basic user pagination"""
#         print("Testing basic pagination...")

#         # Create multiple users
#         for i in range(15):
#             UserService.register(
#                 email=f"user{i}@example.com",
#                 password=f"password{i}",
#                 username=f"user{i}",
#                 firstname=f"First{i}",
#                 lastname=f"Last{i}",
#                 phone_number=f"08{i:08d}",
#                 citizen_id=f"{i:013d}",
#             )

#         options = PaginationOptions()
#         options.page = 1
#         options.limit = 10
#         options.sort_by = "DESC"
#         options.order_by = "id"
#         options.search = ""

#         # Get first page
#         users_page1 = UserService.paginate_user(options)
#         assert len(users_page1) == 10

#         # Get second page
#         options.page = 2
#         users_page2 = UserService.paginate_user(options)
#         assert len(users_page2) == 5

#         print("Basic pagination test passed")

#     def test_paginate_user_with_search(self):
#         """Test user pagination with search"""
#         print("Testing pagination with search...")

#         # Create users with different names
#         UserService.register(
#             email="john@example.com",
#             password="password123",
#             username="johnuser",
#             firstname="John",
#             lastname="Doe",
#             phone_number="0812345678",
#             citizen_id="1234567890123",
#         )

#         UserService.register(
#             email="jane@example.com",
#             password="password456",
#             username="janeuser",
#             firstname="Jane",
#             lastname="Smith",
#             phone_number="0876543210",
#             citizen_id="9876543210987",
#         )

#         UserService.register(
#             email="bob@example.com",
#             password="password789",
#             username="bobuser",
#             firstname="Bob",
#             lastname="Johnson",
#             phone_number="0811223344",
#             citizen_id="1112223334444",
#         )

#         options = PaginationOptions()
#         options.search = "John"
#         options.page = 1
#         options.limit = 10
#         options.sort_by = "DESC"
#         options.order_by = "id"

#         search_results = UserService.paginate_user(options)
#         assert len(search_results) == 1
#         assert search_results[0].firstname == "John"

#         # Search for "user" (should find all users via username)
#         options.search = "user"
#         search_results = UserService.paginate_user(options)
#         assert len(search_results) == 3

#         print("Pagination with search test passed")

#     def test_compare_password(self):
#         """Test password comparison functionality"""
#         print("Testing password comparison...")

#         # Register user
#         user = UserService.register(
#             email="compare@example.com",
#             password="comparepassword123",
#             username="compareuser",
#             firstname="Compare",
#             lastname="Password",
#             phone_number="0812345678",
#             citizen_id="1234567890123",
#         )

#         # Test correct password
#         is_correct = UserService.compare_password(user, "comparepassword123")
#         assert is_correct is True

#         # Test wrong password
#         is_wrong = UserService.compare_password(user, "wrongpassword")
#         assert is_wrong is False

#         print("Password comparison test passed")
